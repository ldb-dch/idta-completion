/*
 * IDTA completion core.
 *
 * SCHEMA lists every item the parties complete in Part 1 (Tables 1 to 4),
 * Part 2 (Extra Protection Clauses) and Part 3 (Commercial Clauses) of the
 * ICO International Data Transfer Agreement, VERSION A1.0 (in force
 * 21 March 2022). Labels use the template's own wording.
 *
 * fillDocx(templateBytes, answers) returns the official ICO .docx with
 * the answers written into its own form fields and blank cells. Nothing
 * else in the document is changed, and Part 4 (Mandatory Clauses) is
 * never touched.
 *
 * Each item maps to the template by position:
 *   ff:     the Nth legacy form field (FORMTEXT or FORMCHECKBOX) in Part 1-3,
 *           counted from 1 in document order;
 *   cell:   the empty cell to the right of the cell with this exact label;
 *   after:  a new paragraph after the paragraph with this exact text.
 *
 * Works in modern browsers and in Node 18+ (uses DecompressionStream).
 */
(function (root) {
  'use strict';

  const TEMPLATE = {
    name: 'ICO International Data Transfer Agreement',
    version: 'VERSION A1.0, in force 21 March 2022',
    sha256: 'ce3477f51ea0380925f7003ba5abd64f5823742ed2f15fd63f71d7c1a789937d',
    source: 'https://ico.org.uk/media2/migrated/4019536/idta.docx',
    fieldCount: 98
  };

  // t: text | area | date | radio | checks
  const SCHEMA = [
    { id: 't1', title: 'Table 1: Parties and signatures', items: [
      { id: 'start_date', t: 'date', label: 'Start date', cell: 'Start date' },
      { group: 'Parties’ details: Exporter (who sends the Restricted Transfer)' },
      { id: 'exp_name', t: 'text', label: 'Full legal name', ff: 1 },
      { id: 'exp_trading', t: 'text', label: 'Trading name (if different)', ff: 2 },
      { id: 'exp_address', t: 'area', label: 'Main address (if a company registered address)', ff: 3 },
      { id: 'exp_regno', t: 'text', label: 'Official registration number (if any) (company number or similar identifier)', ff: 4 },
      { group: 'Parties’ details: Importer (who receives the Restricted Transfer)' },
      { id: 'imp_name', t: 'text', label: 'Full legal name', ff: 5 },
      { id: 'imp_trading', t: 'text', label: 'Trading name (if different)', ff: 6 },
      { id: 'imp_address', t: 'area', label: 'Main address (if a company registered address)', ff: 7 },
      { id: 'imp_regno', t: 'text', label: 'Official registration number (if any) (company number or similar identifier)', ff: 8 },
      { group: 'Key Contact: Exporter' },
      { id: 'exp_kc_name', t: 'text', label: 'Full Name (optional)', ff: 9 },
      { id: 'exp_kc_title', t: 'text', label: 'Job Title', ff: 10 },
      { id: 'exp_kc_contact', t: 'area', label: 'Contact details including email', ff: 11 },
      { group: 'Key Contact: Importer' },
      { id: 'imp_kc_name', t: 'text', label: 'Full Name (optional)', ff: 12 },
      { id: 'imp_kc_title', t: 'text', label: 'Job Title', ff: 13 },
      { id: 'imp_kc_contact', t: 'area', label: 'Contact details including email', ff: 14 },
      { group: 'Importer Data Subject Contact' },
      { id: 'imp_dsc_title', t: 'text', label: 'Job Title', ff: 15 },
      { id: 'imp_dsc_contact', t: 'area', label: 'Contact details including email', ff: 16 },
      { group: 'Signatures confirming each Party agrees to be bound by this IDTA',
        note: 'The “Signed:” boxes are always left blank for each signatory to sign.' },
      { id: 'exp_sig_date', t: 'date', label: 'Exporter: Date of signature', ff: 18 },
      { id: 'exp_sig_name', t: 'text', label: 'Exporter: Full name', ff: 19 },
      { id: 'exp_sig_title', t: 'text', label: 'Exporter: Job title', ff: 20 },
      { id: 'imp_sig_date', t: 'date', label: 'Importer: Date of signature', ff: 22 },
      { id: 'imp_sig_name', t: 'text', label: 'Importer: Full name', ff: 23 },
      { id: 'imp_sig_title', t: 'text', label: 'Importer: Job title', ff: 24 }
    ] },
    { id: 't2', title: 'Table 2: Transfer Details', items: [
      { id: 'gov_law', t: 'radio', label: 'UK country’s law that governs the IDTA',
        note: 'The IDTA says: if no selection has been made, it is the laws of England and Wales.',
        options: [ { v: 'ew', label: 'England and Wales', ff: 25 }, { v: 'ni', label: 'Northern Ireland', ff: 26 }, { v: 'sc', label: 'Scotland', ff: 27 } ] },
      { id: 'claims', t: 'radio', label: 'Primary place for legal claims to be made by the Parties',
        options: [ { v: 'ew', label: 'England and Wales', ff: 28 }, { v: 'ni', label: 'Northern Ireland', ff: 29 }, { v: 'sc', label: 'Scotland', ff: 30 } ] },
      { id: 'exp_status', t: 'radio', label: 'The status of the Exporter (in relation to the Processing of the Transferred Data)',
        options: [ { v: 'controller', label: 'Exporter is a Controller', ff: 31 }, { v: 'processor', label: 'Exporter is a Processor or Sub-Processor', ff: 32 } ] },
      { id: 'imp_status', t: 'radio', label: 'The status of the Importer (in relation to the Processing of the Transferred Data)',
        options: [ { v: 'controller', label: 'Importer is a Controller', ff: 33 },
          { v: 'processor', label: 'Importer is the Exporter’s Processor or Sub-Processor', ff: 34 },
          { v: 'tpc', label: 'Importer is not the Exporter’s Processor or Sub-Processor (and the Importer has been instructed by a Third Party Controller)', ff: 35 } ] },
      { id: 'ukgdpr', t: 'radio', label: 'Whether UK GDPR applies to the Importer',
        options: [ { v: 'applies', label: 'UK GDPR applies to the Importer’s Processing of the Transferred Data', ff: 36 },
          { v: 'not', label: 'UK GDPR does not apply to the Importer’s Processing of the Transferred Data', ff: 37 } ] },
      { group: 'Linked Agreement: if the Importer is the Exporter’s Processor or Sub-Processor',
        note: 'The agreement(s) between the Parties which sets out the Processor’s or Sub-Processor’s instructions for Processing the Transferred Data.',
        when: a => a.imp_status === 'processor', size: 4 },
      { id: 'la_proc_name', t: 'text', label: 'Name of agreement', ff: 38 },
      { id: 'la_proc_date', t: 'date', label: 'Date of agreement', ff: 39 },
      { id: 'la_proc_parties', t: 'text', label: 'Parties to the agreement', ff: 40 },
      { id: 'la_proc_ref', t: 'text', label: 'Reference (if any)', ff: 41 },
      { group: 'Linked Agreement: other agreements',
        note: 'Any agreement(s) between the Parties which set out additional obligations in relation to the Transferred Data, such as a data sharing agreement or service agreement.' },
      { id: 'la_other_name', t: 'text', label: 'Name of agreement', ff: 42 },
      { id: 'la_other_date', t: 'date', label: 'Date of agreement', ff: 43 },
      { id: 'la_other_parties', t: 'text', label: 'Parties to the agreement', ff: 44 },
      { id: 'la_other_ref', t: 'text', label: 'Reference (if any)', ff: 45 },
      { group: 'Linked Agreement: if the Exporter is a Processor or Sub-Processor',
        note: 'The agreement(s) between the Exporter and the Party(s) which sets out the Exporter’s instructions for Processing the Transferred Data.',
        when: a => a.exp_status === 'processor', size: 4 },
      { id: 'la_exp_name', t: 'text', label: 'Name of agreement', ff: 46 },
      { id: 'la_exp_date', t: 'date', label: 'Date of agreement', ff: 47 },
      { id: 'la_exp_parties', t: 'text', label: 'Parties to the agreement', ff: 48 },
      { id: 'la_exp_ref', t: 'text', label: 'Reference (if any)', ff: 49 },
      { id: 'term', t: 'radio', label: 'Term: the Importer may Process the Transferred Data for the following time period',
        options: [ { v: 'linked', label: 'the period for which the Linked Agreement is in force', ff: 50 },
          { v: 'period', label: 'time period:', ff: 51 },
          { v: 'necessary', label: '(only if the Importer is a Controller or not the Exporter’s Processor or Sub-Processor) no longer than is necessary for the Purpose.', ff: 52 } ] },
      { id: 'term_period', t: 'text', label: 'Time period', after: 'time period:', when: a => a.term === 'period' },
      { id: 'ending', t: 'radio', label: 'Ending the IDTA before the end of the Term',
        options: [ { v: 'cannot', label: 'the Parties cannot end the IDTA before the end of the Term unless there is a breach of the IDTA or the Parties agree in writing.', ff: 53 },
          { v: 'notice', label: 'the Parties can end the IDTA before the end of the Term by serving a number of months’ written notice, as set out in Section 29 (How to end this IDTA without there being a breach).', ff: 54 } ] },
      { id: 'ending_months', t: 'text', label: 'Months’ written notice', ff: 55, when: a => a.ending === 'notice' },
      { id: 'end_change', t: 'checks', label: 'Ending the IDTA when the Approved IDTA changes: which Parties may end the IDTA as set out in Section 29.2',
        options: [ { v: 'importer', label: 'Importer', ff: 56 }, { v: 'exporter', label: 'Exporter', ff: 57 }, { v: 'neither', label: 'neither Party', ff: 58, only: true } ] },
      { id: 'onward', t: 'radio', label: 'Can the Importer make further transfers of the Transferred Data?',
        options: [ { v: 'may', label: 'The Importer MAY transfer on the Transferred Data to another organisation or person (who is a different legal entity) in accordance with Section 16.1 (Transferring on the Transferred Data).', ff: 59 },
          { v: 'maynot', label: 'The Importer MAY NOT transfer on the Transferred Data to another organisation or person (who is a different legal entity) in accordance with Section 16.1 (Transferring on the Transferred Data).', ff: 60 } ] },
      { id: 'onward_restr', t: 'checks', label: 'Specific restrictions when the Importer may transfer on the Transferred Data: the Importer MAY ONLY forward the Transferred Data in accordance with Section 16.1',
        options: [ { v: 'writing', label: 'if the Exporter tells it in writing that it may do so.', ff: 61 },
          { v: 'to', label: 'to: (named recipients)', ff: 62 },
          { v: 'setout', label: 'to the authorised receivers (or the categories of authorised receivers) set out in:', ff: 64 },
          { v: 'none', label: 'there are no specific restrictions.', ff: 65, only: true } ] },
      { id: 'onward_to', t: 'area', label: 'to:', ff: 63, when: a => (a.onward_restr || []).includes('to') },
      { id: 'onward_setout', t: 'text', label: 'authorised receivers set out in:', after: 'to the authorised receivers (or the categories of authorised receivers) set out in:', when: a => (a.onward_restr || []).includes('setout') },
      { group: 'Review Dates' },
      { id: 'review_none', t: 'checks', label: 'One-off transfer',
        options: [ { v: 'yes', label: 'No review is needed as this is a one-off transfer and the Importer does not retain any Transferred Data', ff: 66 } ] },
      { id: 'review_first', t: 'date', label: 'First review date', ff: 67 },
      { id: 'review_freq', t: 'checks', label: 'The Parties must review the Security Requirements at least once:',
        options: [ { v: 'months', label: 'each [number] month(s)', ff: 68 }, { v: 'quarter', label: 'each quarter', ff: 70 },
          { v: 'six', label: 'each 6 months', ff: 71 }, { v: 'year', label: 'each year', ff: 72 },
          { v: 'years', label: 'each [number] year(s)', ff: 73 },
          { v: 'change', label: 'each time there is a change to the Transferred Data, Purposes, Importer Information, TRA or risk assessment', ff: 75 } ] },
      { id: 'review_months_n', t: 'text', label: 'Number of months', ff: 69, when: a => (a.review_freq || []).includes('months') },
      { id: 'review_years_n', t: 'text', label: 'Number of years', ff: 74, when: a => (a.review_freq || []).includes('years') }
    ] },
    { id: 't3', title: 'Table 3: Transferred Data', items: [
      { id: 'td_desc', t: 'area', label: 'Transferred Data: the personal data to be sent to the Importer under this IDTA consists of:', after: 'The personal data to be sent to the Importer under this IDTA consists of:' },
      { id: 'td_update', t: 'radio', label: 'Transferred Data updates',
        options: [ { v: 'auto', label: 'The categories of Transferred Data will update automatically if the information is updated in the Linked Agreement referred to.', ff: 76 },
          { v: 'manual', label: 'The categories of Transferred Data will NOT update automatically if the information is updated in the Linked Agreement referred to. The Parties must agree a change under Section 5.3.', ff: 77 } ] },
      { id: 'sc', t: 'checks', label: 'Special Categories of Personal Data and criminal convictions and offences: the Transferred Data includes data relating to:',
        options: [ { v: 'race', label: 'racial or ethnic origin', ff: 78 }, { v: 'political', label: 'political opinions', ff: 79 },
          { v: 'religion', label: 'religious or philosophical beliefs', ff: 80 }, { v: 'union', label: 'trade union membership', ff: 81 },
          { v: 'genetic', label: 'genetic data', ff: 82 }, { v: 'biometric', label: 'biometric data for the purpose of uniquely identifying a natural person', ff: 83 },
          { v: 'health', label: 'physical or mental health', ff: 84 }, { v: 'sex', label: 'sex life or sexual orientation', ff: 85 },
          { v: 'criminal', label: 'criminal convictions and offences', ff: 86 },
          { v: 'none', label: 'none of the above', ff: 87, only: true },
          { v: 'setout', label: 'set out in:', ff: 88 } ] },
      { id: 'sc_setout', t: 'text', label: 'Special category and criminal records data set out in:', after: 'set out in:', when: a => (a.sc || []).includes('setout') },
      { id: 'sc_update', t: 'radio', label: 'Special category and criminal records data updates',
        options: [ { v: 'auto', label: 'The categories of special category and criminal records data will update automatically if the information is updated in the Linked Agreement referred to.', ff: 89 },
          { v: 'manual', label: 'The categories of special category and criminal records data will NOT update automatically if the information is updated in the Linked Agreement referred to. The Parties must agree a change under Section 5.3.', ff: 90 } ] },
      { id: 'ds_desc', t: 'area', label: 'Relevant Data Subjects: the Data Subjects of the Transferred Data are:', after: 'The Data Subjects of the Transferred Data are:' },
      { id: 'ds_update', t: 'radio', label: 'Relevant Data Subjects updates',
        options: [ { v: 'auto', label: 'The categories of Data Subjects will update automatically if the information is updated in the Linked Agreement referred to.', ff: 91 },
          { v: 'manual', label: 'The categories of Data Subjects will not update automatically if the information is updated in the Linked Agreement referred to. The Parties must agree a change under Section 5.3.', ff: 92 } ] },
      { id: 'purpose_how', t: 'checks', label: 'Purpose',
        note: 'The IDTA adds: “In both cases, any other purposes which are compatible with the purposes set out above.”',
        options: [ { v: 'listed', label: 'The Importer may Process the Transferred Data for the following purposes:', ff: 93 },
          { v: 'setout', label: 'The Importer may Process the Transferred Data for the purposes set out in:', ff: 94 } ] },
      { id: 'purpose_list', t: 'area', label: 'Purposes', after: 'The Importer may Process the Transferred Data for the following purposes:', when: a => (a.purpose_how || []).includes('listed') },
      { id: 'purpose_setout', t: 'text', label: 'Purposes set out in:', after: 'The Importer may Process the Transferred Data for the purposes set out in:', when: a => (a.purpose_how || []).includes('setout') },
      { id: 'purpose_update', t: 'radio', label: 'Purpose updates',
        options: [ { v: 'auto', label: 'The purposes will update automatically if the information is updated in the Linked Agreement referred to.', ff: 95 },
          { v: 'manual', label: 'The purposes will NOT update automatically if the information is updated in the Linked Agreement referred to. The Parties must agree a change under Section 5.3.', ff: 96 } ] }
    ] },
    { id: 't4', title: 'Table 4: Security Requirements', items: [
      { id: 'sec_transmission', t: 'area', label: 'Security of Transmission', cell: 'Security of Transmission' },
      { id: 'sec_storage', t: 'area', label: 'Security of Storage', cell: 'Security of Storage' },
      { id: 'sec_processing', t: 'area', label: 'Security of Processing', cell: 'Security of Processing' },
      { id: 'sec_org', t: 'area', label: 'Organisational security measures', cell: 'Organisational security measures' },
      { id: 'sec_tech', t: 'area', label: 'Technical security minimum requirements', cell: 'Technical security minimum requirements' },
      { id: 'sec_update', t: 'radio', label: 'Updates to the Security Requirements',
        options: [ { v: 'auto', label: 'The Security Requirements will update automatically if the information is updated in the Linked Agreement referred to.', ff: 97 },
          { v: 'manual', label: 'The Security Requirements will NOT update automatically if the information is updated in the Linked Agreement referred to. The Parties must agree a change under Section 5.3.', ff: 98 } ] }
    ] },
    { id: 'p2', title: 'Part 2: Extra Protection Clauses', items: [
      { id: 'epc', t: 'area', label: 'Extra Protection Clauses', cell: 'Extra Protection Clauses:' },
      { id: 'epc_tech', t: 'area', label: '(i) Extra technical security protections', cell: '(i) Extra technical security protections' },
      { id: 'epc_org', t: 'area', label: '(ii) Extra organisational protections', cell: '(ii) Extra organisational protections' },
      { id: 'epc_contract', t: 'area', label: '(iii) Extra contractual protections', cell: '(iii) Extra contractual protections' }
    ] },
    { id: 'p3', title: 'Part 3: Commercial Clauses', items: [
      { id: 'commercial', t: 'area', label: 'Commercial Clauses', cell: 'Commercial Clauses' }
    ] }
  ];

  // A group with "when" and "size" shows its next "size" items only when "when" holds.
  const ITEMS = [];
  for (const s of SCHEMA) s.items.forEach((it, i) => {
    if (it.id) ITEMS.push(it);
    if (it.group && it.when) for (let k = 1; k <= it.size; k++) s.items[i + k].gwhen = it.when;
  });

  /* Checks on answers that come from the IDTA's own text. Each returns a
   * message string, or nothing. They are warnings: the IDTA can still be
   * generated. */
  const CHECKS = [
    a => (!a.exp_name || !a.imp_name) && 'Table 1: the full legal name of each Party is not filled in.',
    a => !a.start_date && 'Table 1: no Start date.',
    a => a.imp_status === 'processor' && !a.la_proc_name &&
      'Importer is the Exporter’s Processor or Sub-Processor, but no Linked Agreement setting out its instructions is named. The IDTA says the Exporter must ensure there is a Linked Agreement which complies with Article 28 UK GDPR.',
    a => a.exp_status === 'processor' && !a.la_exp_name &&
      'Exporter is a Processor or Sub-Processor, but the agreement setting out the Exporter’s instructions is not named.',
    a => a.term === 'necessary' && a.imp_status === 'processor' &&
      'Term: “no longer than is necessary for the Purpose” is marked in the IDTA as only for an Importer that is a Controller or not the Exporter’s Processor or Sub-Processor.',
    a => a.term === 'period' && !a.term_period && 'Term: “time period” is ticked but no period is given.',
    a => a.ending === 'notice' && !a.ending_months && 'Ending the IDTA: notice is ticked but the number of months is blank.',
    a => a.onward === 'maynot' && (a.onward_restr || []).length > 0 &&
      'The Importer MAY NOT transfer on, yet restrictions on onward transfers are also ticked. Check these are consistent.',
    a => (a.review_none || []).includes('yes') && (a.review_first || (a.review_freq || []).length) &&
      'Review Dates: “no review is needed” is ticked as well as review dates.',
    a => !a.td_desc && !a.purpose_list && !a.purpose_setout && 'Table 3: no Transferred Data or Purpose is described.'
  ];
  function check(a) { return CHECKS.map(f => f(a)).filter(Boolean); }

  /* ---------- zip ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  async function pipe(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }

  function readZip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Template is not a valid .docx (zip) file.');
    const count = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
    const out = [];
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('Bad zip central directory.');
      const ent = {
        flags: dv.getUint16(p + 8, true), method: dv.getUint16(p + 10, true),
        time: dv.getUint16(p + 12, true), date: dv.getUint16(p + 14, true),
        crc: dv.getUint32(p + 16, true), csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true)
      };
      const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      const off = dv.getUint32(p + 42, true);
      ent.nameBytes = u8.slice(p + 46, p + 46 + nl);
      ent.name = new TextDecoder().decode(ent.nameBytes);
      const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true);
      const start = off + 30 + lnl + lxl;
      ent.raw = u8.slice(start, start + ent.csize);
      out.push(ent); p += 46 + nl + xl + cl;
    }
    return out;
  }
  async function entryData(ent) {
    if (ent.method === 0) return ent.raw;
    if (ent.method === 8) return pipe(ent.raw, new DecompressionStream('deflate-raw'));
    throw new Error('Unsupported zip method ' + ent.method);
  }
  async function setEntry(ent, data) {
    ent.crc = crc32(data); ent.usize = data.length;
    ent.raw = await pipe(data, new CompressionStream('deflate-raw')); ent.csize = ent.raw.length; ent.method = 8;
  }
  function writeZip(entries) {
    const parts = []; const central = []; let off = 0;
    for (const e of entries) {
      const flags = e.flags & ~0x0008;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, flags, true); h.setUint16(8, e.method, true);
      h.setUint16(10, e.time, true); h.setUint16(12, e.date, true); h.setUint32(14, e.crc, true);
      h.setUint32(18, e.csize, true); h.setUint32(22, e.usize, true); h.setUint16(26, e.nameBytes.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), e.nameBytes, e.raw);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, flags, true);
      c.setUint16(10, e.method, true); c.setUint16(12, e.time, true); c.setUint16(14, e.date, true); c.setUint32(16, e.crc, true);
      c.setUint32(20, e.csize, true); c.setUint32(24, e.usize, true); c.setUint16(28, e.nameBytes.length, true);
      c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), e.nameBytes);
      off += 30 + e.nameBytes.length + e.raw.length;
    }
    const csize = central.reduce((n, b) => n + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, csize, true); end.setUint32(16, off, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let q = 0;
    for (const b of all) { out.set(b, q); q += b.length; }
    return out;
  }

  /* ---------- document.xml editing ---------- */
  function esc(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function lines(v) { return String(v).replace(/\r\n?/g, '\n').split('\n'); }
  function runs(v, rPr) {
    return lines(v).map((l, i) => (i ? '<w:r>' + rPr + '<w:br/></w:r>' : '') + '<w:r>' + rPr + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>').join('');
  }
  function textOf(xml) {
    let t = ''; const re = /<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g; let m;
    while ((m = re.exec(xml))) t += m[1];
    return t.replace(/&amp;/g, '&').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
  }
  const PARA = /<w:p\b[^>]*\/>|<w:p\b[^>]*>[\s\S]*?<\/w:p>/;
  function lastOf(s, a, b, before) { return Math.max(s.lastIndexOf(a, before), s.lastIndexOf(b, before)); }

  function formatDate(v) {
    // yyyy-mm-dd -> d Month yyyy (UK long form); anything else is kept as typed
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return v;
    const mon = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m[2] - 1];
    return (+m[3]) + ' ' + mon + ' ' + m[1];
  }
  function valueOf(it, a) {
    const v = a[it.id];
    if (v == null) return '';
    if (it.t === 'date') return formatDate(String(v).trim());
    return String(v).trim();
  }
  function visible(it, a) { return (!it.when || it.when(a)) && (!it.gwhen || it.gwhen(a)); }

  function fillXml(xml, a) {
    if (textOf(xml.slice(0, 20000)).indexOf('VERSION A1.0, in force 21 March 2022') < 0) throw new Error('This template is not IDTA VERSION A1.0. The field map would not be reliable.');
    // Parts 1 to 3 end at the heading paragraph "Part 4: Mandatory Clauses"
    let regionEnd = -1; const hre = new RegExp(PARA.source, 'g'); let h;
    while ((h = hre.exec(xml))) if (textOf(h[0]) === 'Part 4: Mandatory Clauses') { regionEnd = h.index; break; }
    if (regionEnd < 0) throw new Error('Could not find Part 4 in the template.');
    const region = xml.slice(0, regionEnd);
    const edits = []; // {at, del, ins}

    // form fields
    const fields = []; const re = /<w:fldChar w:fldCharType="begin"[^>]*>\s*<w:ffData>([\s\S]*?)<\/w:ffData>/g; let m;
    while ((m = re.exec(region))) fields.push({ at: m.index, ff: m[1], ffAt: m.index + m[0].indexOf('<w:ffData>') });
    if (fields.length !== TEMPLATE.fieldCount) throw new Error('Expected ' + TEMPLATE.fieldCount + ' form fields in Parts 1 to 3, found ' + fields.length + '.');
    function setText(n, v) {
      const f = fields[n - 1]; if (!/<w:textInput/.test(f.ff)) throw new Error('Field ' + n + ' is not a text field.');
      const sep = region.indexOf('w:fldCharType="separate"', f.at);
      const end = region.indexOf('w:fldCharType="end"', sep);
      const from = region.indexOf('</w:r>', sep) + 6;
      const to = lastOf(region, '<w:r>', '<w:r ', end);
      const old = region.slice(from, to);
      const rp = /<w:rPr>[\s\S]*?<\/w:rPr>/.exec(old);
      edits.push({ at: from, del: to - from, ins: runs(v, rp ? rp[0] : '') });
    }
    function tick(n) {
      const f = fields[n - 1]; const s = f.ff.indexOf('<w:checkBox>');
      if (s < 0) throw new Error('Field ' + n + ' is not a tick box.');
      const close = f.ff.indexOf('</w:checkBox>');
      const box = f.ff.slice(s, close);
      if (box.indexOf('<w:checked') >= 0) return;
      const d = /<w:default w:val="[01]"\/>/.exec(box);
      if (!d) throw new Error('Field ' + n + ' has no default.');
      const at = f.ffAt + '<w:ffData>'.length + s + d.index + d[0].length;
      edits.push({ at, del: 0, ins: '<w:checked/>' });
    }

    // paragraphs and cells (only those inside Parts 1 to 3)
    const paras = []; const pre = new RegExp(PARA.source, 'g');
    while ((m = pre.exec(region))) paras.push({ at: m.index, xml: m[0], text: textOf(m[0]) });
    const cells = []; const cre = /<w:tc>[\s\S]*?<\/w:tc>/g;
    while ((m = cre.exec(region))) cells.push({ at: m.index, xml: m[0], text: textOf(m[0]) });

    function afterPara(anchor, v) {
      const hits = paras.filter(p => p.text === anchor);
      if (hits.length !== 1) throw new Error('Anchor paragraph "' + anchor + '" found ' + hits.length + ' times.');
      const p = hits[0];
      const ppr = ((/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(p.xml) || [''])[0]).replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');
      const ins = lines(v).map(l => '<w:p>' + ppr + '<w:r><w:t xml:space="preserve">' + esc(l) + '</w:t></w:r></w:p>').join('');
      edits.push({ at: p.at + p.xml.length, del: 0, ins });
    }
    function intoCell(label, v) {
      const i = cells.findIndex(c => c.text === label);
      if (i < 0 || cells.filter(c => c.text === label).length !== 1) throw new Error('Label cell "' + label + '" not found once.');
      const c = cells[i + 1];
      if (!c || c.text !== '') throw new Error('The cell next to "' + label + '" is not empty.');
      const pm = PARA.exec(c.xml);
      if (!pm) throw new Error('No paragraph in the cell next to "' + label + '".');
      const pAt = c.at + pm.index; const px = pm[0];
      const ppr = (/<w:pPr>[\s\S]*?<\/w:pPr>/.exec(px) || [''])[0];
      const ls = lines(v);
      const first = '<w:r><w:t xml:space="preserve">' + esc(ls[0]) + '</w:t></w:r>';
      const more = ls.slice(1).map(l => '<w:p>' + ppr + '<w:r><w:t xml:space="preserve">' + esc(l) + '</w:t></w:r></w:p>').join('');
      const body = (px.endsWith('/>') ? px.slice(0, -2) + '>' : px.slice(0, -6)) + first + '</w:p>' + more;
      edits.push({ at: pAt, del: px.length, ins: body });
    }

    for (const it of ITEMS) {
      if (!visible(it, a)) continue;
      if (it.t === 'radio' || it.t === 'checks') {
        const chosen = it.t === 'radio' ? [a[it.id]] : (a[it.id] || []);
        for (const o of it.options) if (chosen.includes(o.v)) tick(o.ff);
        continue;
      }
      const v = valueOf(it, a);
      if (!v) continue;
      if (it.ff) setText(it.ff, v);
      else if (it.cell) intoCell(it.cell, v);
      else if (it.after) afterPara(it.after, v);
    }

    edits.sort((x, y) => y.at - x.at);
    for (let i = 1; i < edits.length; i++) if (edits[i].at + edits[i].del > edits[i - 1].at) throw new Error('Overlapping edits.');
    let out = region;
    for (const e of edits) out = out.slice(0, e.at) + e.ins + out.slice(e.at + e.del);
    return out + xml.slice(regionEnd);
  }

  async function fillDocx(templateBytes, answers) {
    const u8 = templateBytes instanceof Uint8Array ? templateBytes : new Uint8Array(templateBytes);
    const entries = readZip(u8);
    const doc = entries.find(e => e.name === 'word/document.xml');
    if (!doc) throw new Error('word/document.xml missing from template.');
    const xml = new TextDecoder().decode(await entryData(doc));
    const filled = fillXml(xml, answers || {});
    await setEntry(doc, new TextEncoder().encode(filled));
    return writeZip(entries);
  }

  const api = { TEMPLATE, SCHEMA, ITEMS, check, fillDocx, fillXml, visible, formatDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IDTA = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
