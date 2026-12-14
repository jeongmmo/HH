import test from 'node:test';
import assert from 'node:assert/strict';
import {
  align, at, buildIndex, corr, curves, delta, expected, ids, major, meta,
  names, pearson, sheets, snapshot, terms, validValue
} from './dist/model.js';

// Synthetic dates and values only. No workbook or network access required.
const days = ['2099-12-30', '2100-01-04', '2100-01-05', '2100-01-06',
              '2100-01-07', '2100-01-08', '2100-01-11'];
function fixture() {
  return expected.map(headers => ({
    dates: days,
    columns: Object.fromEntries(Object.keys(headers).map(k => [k, days.map(() => null)]))
  }));
}

test('input mappings, spreads and maturity ordering are consistent', () => {
  assert.equal(names.length, sheets.length);
  assert.equal(sheets.length, expected.length);
  for (const id of major) assert.ok(ids.includes(id));
  for (const {id, file, col, key, pair, unit} of Object.values(meta)) {
    if (pair) {
      assert.equal(unit, 'bp');
      for (const leg of pair) {
        assert.equal(meta[leg].file, file);
        assert.equal(meta[leg].unit, '%');
      }
    } else {
      assert.ok(key);
      assert.equal(expected[file][col], key, id);
    }
  }
  for (const curve of Object.values(curves)) {
    const tenors = curve.split(' ').map(id => Number(meta[id].key.match(/(\d+)y$/i)[1]));
    assert.deepEqual(tenors, terms);
  }
});

test('percentage-point rates become bp, existing bp stay bp, prices use returns', () => {
  assert.equal(delta('I', -0.125, 0), -12.5);
  assert.equal(delta('AP', 20, 25), -5);
  assert.equal(delta('M-I', 5, -10), 15);
  assert.equal(delta('IO', 75, 60), 25);
  assert.equal(delta('V', 15, 20), -25);
  for (const base of [0, -5, null, NaN]) assert.equal(delta('bGG', 10, base), null);
  assert.equal(delta('I', Infinity, 1), null);
  assert.ok(validValue('bGG', days[0], -10));
  assert.ok(!validValue('V', days[0], 0));
});

test('spreads require both legs on the same day and preserve inversion and zero', () => {
  const books = fixture();
  books[0].columns.M = [1, null, 2, 1, null, null, null];
  books[0].columns.I = [2, 2, null, 1, null, null, null];
  const s = buildIndex(books);
  assert.deepEqual(s['M-I'], {days:[days[0], days[3]], nums:[-100, 0]});
  assert.equal(snapshot(s, days[3])['M-I'][1], 100);
  books[0].columns.I.pop();
  assert.throws(() => buildIndex(books));
});

test('as-of selection uses valid observations only and YTD uses prior year-end', () => {
  const books = fixture();
  books[0].columns.IO = [10, 15, null, 20, 25, 30, 40];
  books[1].columns.GG = [7, null, null, 9, null, null, 1000];
  const s = buildIndex(books);
  assert.equal(at([], days[0]), -1);
  assert.equal(at(days, '2100-01-02'), 0);
  assert.equal(snapshot(s, '2099-01-01').IO.v, undefined);
  const rows = snapshot(s, '2100-01-09');
  assert.equal(rows.bGG.t, days[3]);
  assert.equal(rows.bGG.v, 9);
  assert.equal(rows.IO.ytd, 200);
  assert.equal(rows.IO[5], null);
  assert.equal(snapshot(s, days[6]).IO[5], 300);
});

test('align levels before changes and end the sample at the requested date', () => {
  const s = {
    I: {days, nums:[0, 1, 90, 3, 6, 10, 99]},
    IO: {days:days.filter((_, i) => i !== 2), nums:[8, 16, 24, 24, 12, 1000]}
  };
  assert.deepEqual(align(s, ['I','IO'], days[1], days[3]), {
    dates:[days[1], days[3]], data:[[1,16],[3,24]]
  });
  // Last three aligned changes are +200/+300/+400 bp vs +50/0/-50 percent.
  const c = corr(s, ['I','IO'], days[5], 3);
  assert.deepEqual([c.start, c.end, c.n], [days[1], days[5], 3]);
  assert.deepEqual(c.matrix, [[1,-1],[-1,1]]);
  assert.equal(corr(s, ['I','IO'], days[1], 30).matrix[0][1], null);
  assert.equal(pearson([3,3,3], [1,2,3]), null);
  assert.equal(pearson([0,1,2], [1,0,1]), 0);
});

import {assignFiles} from './dist/picker.js';

test('workbook slots handle a reversed pair, single replacements and downloaded copies',()=>{
  const info={name:'data_info (1).xlsx',size:12},bb={name:'DATA_BB.xlsx',size:22};
  const other={name:'daily.xlsx',size:3};
  const empty=[null,null];
  assert.deepEqual(assignFiles(empty,[bb,info]),[info,bb]);
  assert.deepEqual(assignFiles(empty,[other,info]),[info,other]);
  assert.deepEqual(assignFiles([info,bb],[other],1),[info,other]);
  assert.throws(()=>assignFiles(empty,[bb,bb]));
  assert.throws(()=>assignFiles(empty,[{name:'data_info.csv',size:12}]));
  assert.throws(()=>assignFiles(empty,[{name:'data_info.xlsx',size:0}]));
  assert.throws(()=>assignFiles(empty,[info,bb,other]));
  assert.deepEqual(empty,[null,null]);
});

import {canLoad} from './dist/picker.js';
import {loadFiles} from './dist/read.mjs';
import {availableSelection,prepareData} from './dist/model.js';

test('one DailyRate file is sufficient, D alone cannot supply the primary calendar',async()=>{
  const info={name:'data_info (2).xlsx',size:4096},bb={name:'data_bb.xlsx',size:8192};
  assert.equal(canLoad(assignFiles([null,null],[info])),true);
  assert.equal(canLoad(assignFiles([null,null],[bb])),false);
  assert.equal(canLoad([info,bb]),true);
  assert.equal(canLoad([]),false);
  await assert.rejects(loadFiles([null,bb]),/data_info/);
  assert.throws(()=>buildIndex([null,fixture()[1]]), /DailyRate/);
});

function populated(){
  const books=fixture();
  for(const book of books)for(const col of Object.keys(book.columns)){
    book.columns[col]=days.map((_,i)=>10+i*i);
  }
  return books;
}
test('single workbook includes every primary history, spread and curve, with no D placeholders',()=>{
  const [info,bb]=populated();
  const only=prepareData([info]).index,both=prepareData([info,bb]).index;
  assert.equal(Object.keys(only).length,130);
  assert.equal(Object.keys(both).length,157);
  const rows=snapshot(only,days.at(-1));
  assert.equal(rows.bGG,undefined);
  assert.equal(rows['M-I'].v,0);
  for(const id of ids){
    assert.equal(Object.hasOwn(rows,id),meta[id].file===0);
    if(meta[id].file===0) assert.deepEqual(only[id],both[id]);
  }
  for(const id of Object.values(curves).join(' ').split(' '))assert.ok(only[id]);
  const keys=availableSelection(only,['IO','bGG','AL'],['I','V'],2);
  assert.deepEqual(keys,['IO','AL']);
  assert.equal(corr(only,keys,days.at(-1),5).n,5);
  assert.deepEqual(availableSelection(only,['bGG'],['IO','IM']),['IO','IM']);
  assert.deepEqual(availableSelection(only,['bGG','I'],['I','AL','bFK'],2),['I','AL']);
});

test('an info-only update can keep a dated secondary source or clear it explicitly',()=>{
  const previous=populated();
  const [fresh,other]=populated();
  previous[1].columns.GG[6]=null;
  fresh.columns.IO[6]=100;
  const kept=prepareData([fresh],previous,true);
  const result=snapshot(kept.index,days.at(-1));
  assert.equal(result.IO.v,100);
  assert.equal(result.bGG.t,days[5]);
  assert.equal(kept.books[1],previous[1]);
  assert.equal(prepareData([fresh],previous,false).index.bGG,undefined);
  assert.equal(prepareData([fresh,other],previous,true).books[1],other);
  assert.equal(prepareData([fresh],undefined,true).books.length,1);
  fresh.columns.IO.fill(null);
  assert.throws(()=>prepareData([fresh],previous,true),/KOSPI/);
  assert.ok(prepareData(previous).index.IO.days.length);
});
