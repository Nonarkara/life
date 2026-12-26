import test from 'node:test';
import assert from 'node:assert/strict';
import {thaiYears} from '../../scripts/thai-years.mjs';
import pack from '../../dist/course/translations-th.js';

test('Thai years are Buddhist era; source credits and codes are left alone',()=>{
  assert.equal(thaiYears('เกิด ค.ศ. 1981'),'เกิด พ.ศ. 2524');
  assert.equal(thaiYears('แชมป์ลีก 1981–82 · 1999–00 · 1993-95'),'แชมป์ลีก 2524–25 · 2542–43 · 2536-38');
  assert.equal(thaiYears('รัฐประหารปี 2006/2014, หลังปี 2025 ยังไม่มี'),'รัฐประหารปี 2549/2557, หลังปี 2568 ยังไม่มี');
  assert.equal(thaiYears('(The Thaiger, 2024) แบบฟอร์ม L-2026 · v2026.1'),'(The Thaiger, 2024) แบบฟอร์ม L-2026 · v2026.1');
  assert.equal(thaiYears('4,086 คน ฿2,000 พ.ศ. 2524'),'4,086 คน ฿2,000 พ.ศ. 2524');
});

test('the Thai pack holds no ค.ศ. year outside a source credit or a code',()=>{
  const left=[...pack.values()].filter(line=>thaiYears(line)!==line);
  assert.deepEqual(left,[]);
});
