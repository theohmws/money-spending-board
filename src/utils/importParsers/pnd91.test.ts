import { parseTaxForm } from '@/utils/importParsers/pnd91';
import { calculateThaiTax, TAX_RULES } from '@/utils/thaiTax';

// Mirrors the extracted text of a real tax-year 2568 ภ.ง.ด.91 e-filing PDF
// (line order, labels, figures on their own row) with made-up amounts and
// no personal details.
const PND91_2568 = `หมายเลขอ้างอิง : P910000000000
แบบแสดงรายการภาษีเงินได้บุคคลธรรมดา
ปีภาษี 2568
2568 ภ.ง.ด.91
ผู้มีเงินได้ 0 0 0 0 0 0 0 0 0 0 0 0 0 คู่สมรส
ภาษีที่ชำระไว้เกิน 5,000.00 บาท
ก การคำนวณภาษี
1. เงินเดือน ค่าจ้าง บำนาญ ฯลฯ
ข 5. 600,000.00
2. หัก เงินได้ที่ได้รับยกเว้น ( ยกมาจาก ข 6. ) 0.00
600,000.00
3. คงเหลือ (1. - 2.)
4. หัก ค่าใช้จ่าย
( ร้อยละ 50 ของ 3. แต่ไม่เกินที่กฎหมายกำหนด) 100,000.00
5. คงเหลือ (3. - 4.) 500,000.00
8. หัก เงินบริจาค ( 2 เท่าของจำนวนเงินที่ได้จ่ายไปจริง แต่ไม่เกิน ร้อยละ 10 ของ 7. ) 400.00
10. หัก เงินบริจาค (ไม่เกิน ร้อยละ 10 ของ 9. ) 100.00
11. เงินได้สุทธิ (9. - 10.) 216,500.00
12. ภาษีคำนวณจากเงินได้สุทธิตาม 11. 3,325.00
15. หัก ü ภาษีเงินได้หัก ณ ที่จ่าย 12,000.00
1. เงินสะสม กองทุนสำรองเลี้ยงชีพ
(ส่วนที่เกิน 10,000 บาท) 2,000.00
2. เงินสะสม กบข.
หรือกองทุนรวมไทยเพื่อความยั่งยืนหรือเบี้ยประกันชีวิตแบบบำนาญ)
ใบแนบ ภ.ง.ด.90 ü ภ.ง.ด.91 ปีภาษี 2568
ผู้มีเงินได้ ( 60,000 บาท หรือ 120,000 บาท แล้วแต่กรณี) 60,000.00
2. คู่สมรส ( 60,000 บาท กรณีมีเงินได้รวมคำนวณภาษีหรือไม่มีเงินได้)
3. บุตร คนละ 30,000 บาท 1 คน
บุตร (ตั้งแต่คนที่ 2 เป็นต้นไปที่เกิดในหรือหลังปี พ.ศ. 2561) คนละ 60,000 บาท คน
4. อุปการะเลี้ยงดูบิดามารดา (ให้กรอกเลขประจำตัวประชาชน) 60,000.00
5. อุปการะเลี้ยงดูคนพิการหรือคนทุพพลภาพ (ยกมาจากแบบ ล.ย.04)
6. เบี้ยประกันสุขภาพบิดามารดาของผู้มีเงินได้และคู่สมรส (ให้กรอกเลขประจำตัวประชาชน) 3,000.00
7. เบี้ยประกันชีวิต 40,000.00
เบี้ยประกันสุขภาพ 6,000.00
เบี้ยประกันชีวิตแบบบำนาญ
8. เงินสะสมกองทุนสำรองเลี้ยงชีพ (ส่วนที่ไม่เกิน 10,000 บาท) 10,000.00
9. เงินสะสมกองทุนการออมแห่งชาติ
10. ค่าซื้อหน่วยลงทุนในกองทุนรวมเพื่อการเลี้ยงชีพ 20,000.00
11. ดอกเบี้ยเงินกู้ยืมเพื่อซื้อ เช่าซื้อ หรือสร้างอาคารอยู่อาศัย
12. เงินสมทบกองทุนประกันสังคม 9,000.00
14. ค่าฝากครรภ์และค่าคลอดบุตร
15. เงินที่บริจาคแก่พรรคการเมือง
17. ค่าซื้อสินค้าหรือค่าบริการ Easy E-Receipt 2.0 (ตั้งแต่วันที่ 16 ม.ค. 2568 - 28 ก.พ. 2568)
25,000.00
เฉพาะที่ได้รับใบกำกับภาษีหรือใบรับอิเล็กทรอนิกส์ (e-Tax Invoice & e-Receipt)
17.1 ค่าซื้อสินค้าและค่าบริการในระบบภาษีมูลค่าเพิ่ม 25,000.00
18. ค่าซื้อหน่วยลงทุนในกองทุนรวมไทยเพื่อความยั่งยืน (Thai ESG) 15,000.00
19. ค่าซื้อหน่วยลงทุนในกองทุนรวมไทยเพื่อความยั่งยืนแบบพิเศษ (Thai ESGX) 5,000.00
20. ค่าจ้างก่อสร้างอาคารเพื่ออยู่อาศัยขึ้นใหม่ให้แก่ผู้รับจ้างซึ่งเป็นผู้ประกอบการจดทะเบียนภาษีมูลค่าเพิ่ม
21. ค่าซื้องานศิลปะ
22. ค่าท่องเที่ยวภายในประเทศ (ตั้งแต่วันที่ 29 ต.ค. 2568 - 15 ธ.ค. 2568) 3,000.00
22.1 เที่ยวเมืองหลัก ใบกำกับภาษี (e-Tax Invoice) 3,000.00 ใบกำกับภาษี (กระดาษ)
23. อื่น ๆ
24. รวม (1. ถึง 23. ) ยกไปรวมใน ข้อ 11 2. ของแบบ ภ.ง.ด.90
283,000.00`;

describe('parseTaxForm', () => {
  const parsed = parseTaxForm(PND91_2568)!;

  it('reads the year and form type', () => {
    expect(parsed.taxYear).toBe(2568);
    expect(parsed.formType).toBe('91');
  });

  it('reads income, withholding and the tax on the form', () => {
    expect(parsed.income).toBe(600_000);
    expect(parsed.withheld).toBe(12_000);
    expect(parsed.taxOnForm).toBe(3_325);
  });

  it('maps each deduction to its tax-tab field', () => {
    expect(parsed.deductions).toEqual({
      parentsHealthInsurance: 3_000,
      lifeInsurance: 40_000,
      healthInsurance: 6_000,
      rmf: 20_000,
      socialSecurity: 9_000,
      easyEReceipt: 25_000,
      thaiEsg: 15_000,
      domesticTravel: 3_000,
      providentFund: 12_000,
      donation: 500,
      children: 1,
      parents: 2,
    });
    expect(parsed.hasNonEarningSpouse).toBe(false);
  });

  it('lists items with an amount that the tax tab has no field for', () => {
    expect(parsed.unsupported).toEqual(['Thai ESGX']);
  });

  it('gives the same tax as our own calculation once everything is in', () => {
    const result = calculateThaiTax(
      {
        annualIncome: parsed.income!,
        deductions: parsed.deductions,
        withheld: parsed.withheld!,
      },
      TAX_RULES[2568]!
    );
    // 600k - 100k expense - 283k allowances - 500 donations
    // = 216,500 -> (216,500 - 150,000) x 5% = 3,325, as on the form
    expect(result.netIncome).toBe(216_500);
    expect(result.tax).toBe(3_325);
  });

  it('rejects text that is not a ภ.ง.ด.90/91', () => {
    expect(parseTaxForm('KTC statement 01/01/25')).toBeNull();
  });
});
