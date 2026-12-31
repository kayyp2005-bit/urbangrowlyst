import { describe, expect, it } from 'vitest';
import { parseContactCsv, parseTagCell } from './parse-contact-csv';

describe('parseTagCell', () => {
  it('splits comma-separated tags and trims whitespace', () => {
    expect(parseTagCell(' VIP , Lead ,  ')).toEqual(['VIP', 'Lead']);
  });

  it('splits semicolon-separated tags', () => {
    expect(parseTagCell('VIP; Lead; Customer')).toEqual([
      'VIP',
      'Lead',
      'Customer',
    ]);
  });

  it('de-dupes case-insensitively', () => {
    expect(parseTagCell('vip, VIP, Lead')).toEqual(['vip', 'Lead']);
  });

  it('returns empty for blank values', () => {
    expect(parseTagCell('')).toEqual([]);
    expect(parseTagCell(undefined)).toEqual([]);
  });
});

describe('parseContactCsv', () => {
  it('parses optional tags column', () => {
    const csv = `phone,name,tags
+15551234567,Alice,"VIP, Lead"
+15559876543,Bob,Customer`;

    expect(parseContactCsv(csv)).toEqual({
      hasPhoneColumn: true,
      hasOptInColumn: false,
      hasTagsColumn: true,
      hasCompanyColumn: false,
      rows: [
        {
          phone: '+15551234567',
          name: 'Alice',
          email: undefined,
          company: undefined,
          tagNames: ['VIP', 'Lead'],
        },
        {
          phone: '+15559876543',
          name: 'Bob',
          email: undefined,
          company: undefined,
          tagNames: ['Customer'],
        },
      ],
    });
  });

  it('keeps a row with an empty phone cell instead of dropping it silently', () => {
    const csv = `phone,name
+15551234567,Alice
,Bob`;

    const { rows } = parseContactCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({
      phone: '',
      name: 'Bob',
      email: undefined,
      company: undefined,
      tagNames: [],
    });
  });

  it('returns empty tagNames when tags column is absent', () => {
    const csv = `phone,name
+15551234567,Alice`;

    expect(parseContactCsv(csv)).toEqual({
      hasPhoneColumn: true,
      hasOptInColumn: false,
      hasTagsColumn: false,
      hasCompanyColumn: false,
      rows: [
        {
          phone: '+15551234567',
          name: 'Alice',
          email: undefined,
          company: undefined,
          tagNames: [],
        },
      ],
    });
  });

  it('reads Excel exports: byte-order mark, semicolons and tabs', () => {
    const expected = {
      hasPhoneColumn: true,
      hasOptInColumn: false,
      hasTagsColumn: true,
      hasCompanyColumn: false,
      rows: [
        { phone: '+5511999990000', name: 'Ana', email: undefined, company: undefined, tagNames: ['VIP', 'Lead'] },
      ],
    };
    expect(parseContactCsv('\uFEFFphone;name;tags\r\n+5511999990000;Ana;"VIP, Lead"')).toEqual(expected);
    expect(parseContactCsv('phone\tname\ttags\n+5511999990000\tAna\tVIP; Lead')).toEqual(expected);
    expect(parseContactCsv('\uFEFFphone,name,tags\n+5511999990000,Ana,"VIP, Lead"')).toEqual(expected);
  });

  it('parses an opt-in column with truthy, falsey, blank, and unknown values', () => {
    const csv = `phone,opt_in
+15551230001,yes
+15551230002,TRUE
+15551230003,1
+15551230004,opted_in
+15551230005,no
+15551230006,FALSE
+15551230007,0
+15551230008,unsubscribed
+15551230009,STOP
+15551230010,
+15551230011,maybe`;
    const result = parseContactCsv(csv);
    expect(result.hasOptInColumn).toBe(true);
    expect(result.rows.map((r) => r.optInStatus)).toEqual([
      'opted_in',
      'opted_in',
      'opted_in',
      'opted_in',
      'opted_out',
      'opted_out',
      'opted_out',
      'opted_out',
      'opted_out',
      null,
      'unknown',
    ]);
  });

  it('accepts header aliases for the opt-in column', () => {
    for (const header of ['opted_in', 'consent', 'opt-in', 'opt_in_status']) {
      const result = parseContactCsv(`phone,${header}\n+15551230001,yes`);
      expect(result.hasOptInColumn, header).toBe(true);
      expect(result.rows[0].optInStatus, header).toBe('opted_in');
    }
  });

  it('preserves escaped double quotes inside quoted fields', () => {
    const csv = `phone,name,company
+15551234567,Alice,"Acme ""Ltd"""`;

    const { rows } = parseContactCsv(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0].company).toBe('Acme "Ltd"');
  });

  it('keeps quoted fields containing newlines within one row', () => {
    const csv = `phone,name,company
+15551234567,Alice,"Acme Ltd
Unit 4, London"
+15559876543,Bob,Beta`;

    const { rows } = parseContactCsv(csv);

    expect(rows).toHaveLength(2);
    expect(rows[0].company).toBe('Acme Ltd\nUnit 4, London');
    expect(rows[1]).toEqual({
      phone: '+15559876543',
      name: 'Bob',
      email: undefined,
      company: 'Beta',
      tagNames: [],
    });
  });

  it("preserves apostrophes in names", () => {
    const csv = `phone,name
+15551234567,O'Brien`;

    expect(parseContactCsv(csv).rows[0].name).toBe("O'Brien");
  });

  it('strips matching outer single quotes from cells', () => {
    const csv = `phone,name,company
'+15551234567','Acme Ltd','O'Brien'
+15559876543,'Tis the Season,Plain Co`;

    const { rows } = parseContactCsv(csv);

    expect(rows[0]).toMatchObject({
      phone: '+15551234567',
      name: 'Acme Ltd',
      company: "O'Brien",
    });
    expect(rows[1]).toMatchObject({
      phone: '+15559876543',
      name: "'Tis the Season",
      company: 'Plain Co',
    });
  });
});
