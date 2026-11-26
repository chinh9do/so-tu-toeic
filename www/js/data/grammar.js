// Nội dung ngữ pháp & từ loại có sẵn trong app (dựa trên sheet "Loại từ" và "Thứ tự" của bạn, bổ sung thêm cho TOEIC).

export const POS = [
  {
    key: 'noun', short: 'n', name: 'Danh từ', en: 'Noun', cls: 'pos-n',
    what: 'Gọi tên người, vật, sự việc, ý tưởng. Làm chủ ngữ, tân ngữ hoặc bổ ngữ trong câu.',
    positions: [
      ['Sau mạo từ / hạn định từ (a, an, the, this, each, some…)', 'the agreement, each attendee'],
      ['Sau tính từ sở hữu (my, our, their, its…)', 'our customers, its reputation'],
      ['Sau tính từ', 'a valid contract, a significant increase'],
      ['Sau giới từ', 'in addition to, because of the delay'],
      ['Đầu câu làm chủ ngữ', 'Customer satisfaction is our priority.'],
      ['Sau động từ làm tân ngữ', 'We received your application.'],
      ['Trước “of”', 'the cancellation of the order'],
      ['Ghép với danh từ khác (N + N)', 'sales department, safety regulations'],
    ],
    signs: '-tion, -sion, -ment, -ness, -ity, -ance/-ence, -ancy/-ency, -ship, -hood, -ism, -dom, -cy, -ure, -age, -al (approval); người: -er/-or, -ist, -ant/-ent, -ee, -ian',
    notes: [
      'Danh từ đếm được số ít phải có a/an/the/my… đứng trước: “a contract”, không nói “contract” trơn.',
      'Phân biệt người – vật: applicant (người nộp) / application (đơn); employee / employer / employment.',
      'Danh từ không đếm được hay gặp: information, equipment, furniture, advice, luggage, merchandise, feedback.',
    ],
  },
  {
    key: 'verb', short: 'v', name: 'Động từ', en: 'Verb', cls: 'pos-v',
    what: 'Diễn tả hành động hoặc trạng thái. Là “xương sống” của mệnh đề — mỗi mệnh đề cần một động từ chia thì.',
    positions: [
      ['Sau chủ ngữ (chia theo thì và số)', 'The manager approves all expenses.'],
      ['Sau động từ khuyết thiếu will/can/should/must/may → nguyên mẫu', 'Employees must submit the form.'],
      ['Sau “to” → nguyên mẫu', 'We plan to expand overseas.'],
      ['Đầu câu mệnh lệnh', 'Please contact the front desk.'],
      ['Sau trợ động từ do/does/did → nguyên mẫu', 'Did you receive the invoice?'],
    ],
    signs: '-ize/-ise, -ify/-fy, -ate, -en; tiền tố en-/em- (enable, ensure, empower)',
    notes: [
      'Ngoại lệ “to + V-ing”: look forward to, be committed to, be dedicated to, be used to, object to.',
      'Bị động: be + V3 (The order was shipped). Chủ ngữ là vật thường đi với bị động.',
      'Mệnh đề chỉ có một động từ chính chia thì; các động từ khác phải ở dạng to V / V-ing / V3.',
    ],
  },
  {
    key: 'adj', short: 'adj', name: 'Tính từ', en: 'Adjective', cls: 'pos-adj',
    what: 'Mô tả, bổ nghĩa cho danh từ (tính chất, đặc điểm, trạng thái).',
    positions: [
      ['Trước danh từ (a/the + adj + N)', 'a reliable supplier, the annual report'],
      ['Sau to be và động từ nối: become, seem, remain, stay, look, feel, sound, appear, prove', 'The prices remain competitive.'],
      ['Sau make / keep / find / consider + tân ngữ', 'Keep the office clean. We found the offer attractive.'],
      ['Sau trạng từ chỉ mức độ: very, extremely, highly, quite, so, too', 'highly effective, extremely busy'],
      ['Trong so sánh: as … as, more/most …', 'as efficient as, the most popular model'],
      ['Sau đại từ bất định something/anything/nothing', 'something important'],
    ],
    signs: '-ive, -able/-ible, -ful, -less, -ous/-ious, -al/-ical, -ic, -ent/-ant, -ary/-ory, -ish, -y, -ly (friendly), -ed/-ing',
    notes: [
      '-ed (người cảm thấy): interested, satisfied. -ing (vật gây ra cảm giác): interesting, satisfying.',
      'Một số tính từ đuôi -ly: friendly, costly, timely, likely, lively, orderly, elderly.',
      'Tính từ không có dạng số nhiều: “two new products”, không phải “news products”.',
    ],
  },
  {
    key: 'adv', short: 'adv', name: 'Trạng từ', en: 'Adverb', cls: 'pos-adv',
    what: 'Bổ nghĩa cho động từ, tính từ, trạng từ khác hoặc cả câu (cách thức, mức độ, tần suất, thời gian).',
    positions: [
      ['Trước hoặc sau động từ thường', 'She quickly replied. / She replied quickly.'],
      ['Giữa trợ động từ và động từ chính', 'has recently opened, will soon announce'],
      ['Trước tính từ', 'highly competitive, fully compatible'],
      ['Giữa be và V3 / V-ing', 'is conveniently located, is currently being reviewed'],
      ['Sau động từ + tân ngữ', 'complete the task efficiently'],
      ['Đầu câu, có dấu phẩy', 'Unfortunately, the meeting was cancelled.'],
    ],
    signs: 'tính từ + -ly (đa số); -ward(s), -wise',
    notes: [
      'Từ vừa là tính từ vừa là trạng từ: hard, fast, late, early, high, daily, monthly.',
      'hardly = hầu như không; lately = gần đây; highly = rất (không phải “cao”).',
      'Trạng từ tần suất (always, usually, often, rarely) đứng trước động từ thường, sau to be.',
    ],
  },
  {
    key: 'pron', short: 'pron', name: 'Đại từ', en: 'Pronoun', cls: 'pos-x',
    what: 'Thay thế cho danh từ để tránh lặp lại.',
    positions: [
      ['Chủ ngữ: I, you, he, she, it, we, they', 'They signed the agreement.'],
      ['Tân ngữ (sau động từ/giới từ): me, him, her, us, them', 'Please send them the file.'],
      ['Tính từ sở hữu + danh từ: my, his, their, its', 'their proposal'],
      ['Đại từ sở hữu (đứng một mình): mine, his, theirs', 'The idea was theirs.'],
      ['Phản thân: myself, himself, themselves', 'He reviewed the report himself. / by herself'],
    ],
    signs: 'Không có đuôi nhận biết — học theo bảng.',
    notes: [
      'TOEIC hay hỏi chọn đúng dạng: they / them / their / theirs / themselves.',
      'Đại từ quan hệ: who (người), which (vật), that (cả hai, không sau dấu phẩy), whose (sở hữu).',
    ],
  },
  {
    key: 'prep', short: 'prep', name: 'Giới từ', en: 'Preposition', cls: 'pos-x',
    what: 'Nối danh từ / cụm danh từ / V-ing với phần còn lại của câu (thời gian, nơi chốn, nguyên nhân…).',
    positions: [
      ['Giới từ + danh từ / cụm danh từ', 'during the meeting, due to the delay'],
      ['Giới từ + V-ing', 'before signing, after reviewing the file'],
      ['Thời gian: at (giờ), on (ngày/thứ), in (tháng/năm), by (hạn chót), until (kéo dài tới), within (trong vòng)', 'by Friday, within 30 days'],
    ],
    signs: 'Không có đuôi nhận biết.',
    notes: [
      'Giới từ + cụm danh từ; liên từ + mệnh đề: despite / although, because of / because, during / while.',
      'Cụm giới từ hay gặp: according to, in addition to, prior to, regardless of, in charge of.',
    ],
  },
  {
    key: 'conj', short: 'conj', name: 'Liên từ', en: 'Conjunction', cls: 'pos-x',
    what: 'Nối từ, cụm từ hoặc mệnh đề.',
    positions: [
      ['Kết hợp: and, but, or, so, yet', 'fast but expensive'],
      ['Tương quan: both…and, either…or, neither…nor, not only…but also', 'Neither the manager nor the staff…'],
      ['Phụ thuộc + mệnh đề: although, because, if, unless, once, while, whereas, as soon as', 'Although sales rose, profits fell.'],
    ],
    signs: 'Không có đuôi nhận biết.',
    notes: ['Sau liên từ phụ thuộc phải là mệnh đề (S + V).', 'Neither … nor: động từ chia theo chủ ngữ gần nhất.'],
  },
  {
    key: 'det', short: 'det', name: 'Hạn định từ', en: 'Determiner', cls: 'pos-x',
    what: 'Đứng trước danh từ để xác định số lượng, sở hữu hoặc tính xác định (a/an/the, this, each, many…).',
    positions: [
      ['each / every + danh từ số ít', 'each employee, every applicant'],
      ['many / few / several / a number of + danh từ đếm được số nhiều', 'several candidates'],
      ['much / little / a great deal of + không đếm được', 'much information'],
      ['another + số ít; other + số nhiều; the other(s)', 'another option, other options'],
    ],
    signs: 'Không có đuôi nhận biết.',
    notes: ['“a number of + N số nhiều + động từ số nhiều”; “the number of + N số nhiều + động từ số ít”.'],
  },
];

// Bảng hậu tố. pos: n | v | adj | adv
export const SUFFIXES = [
  { suf: '-tion / -sion / -ation', pos: 'n', m: 'hành động, quá trình', ex: 'action, decision, cancellation', root: 'act, decide, cancel', match: ['tion', 'sion'] },
  { suf: '-ment', pos: 'n', m: 'kết quả, trạng thái', ex: 'agreement, development, payment', root: 'agree, develop, pay', match: ['ment'] },
  { suf: '-ness', pos: 'n', m: 'trạng thái, tính chất', ex: 'kindness, awareness, effectiveness', root: 'kind, aware, effective', match: ['ness'] },
  { suf: '-ity / -ty', pos: 'n', m: 'tính chất', ex: 'activity, popularity, capacity', root: 'active, popular', match: ['ity'] },
  { suf: '-ance / -ence', pos: 'n', m: 'trạng thái, hành động', ex: 'assurance, importance, difference', root: 'assure, important, differ', match: ['ance', 'ence'] },
  { suf: '-ancy / -ency', pos: 'n', m: 'tình trạng, phẩm chất', ex: 'vacancy, urgency, efficiency', root: 'vacant, urgent, efficient', match: ['ancy', 'ency'] },
  { suf: '-ship', pos: 'n', m: 'mối quan hệ, vị trí', ex: 'partnership, leadership, membership', root: 'partner, leader', match: ['ship'] },
  { suf: '-hood', pos: 'n', m: 'trạng thái, thời kỳ', ex: 'childhood, likelihood', root: 'child, likely', match: ['hood'] },
  { suf: '-ism / -ist', pos: 'n', m: 'học thuyết / người theo nghề', ex: 'tourism, specialist, analyst', root: 'tour, special', match: ['ism', 'ist'] },
  { suf: '-cy / -dom', pos: 'n', m: 'trạng thái, lĩnh vực', ex: 'accuracy, policy, freedom', root: 'accurate, free', match: ['acy', 'dom'] },
  { suf: '-ure / -age', pos: 'n', m: 'hành động, kết quả, tập hợp', ex: 'failure, procedure, shortage, package', root: 'fail, proceed, short, pack', match: ['ure', 'age'] },
  { suf: '-er / -or / -ee / -ant / -ent / -ian', pos: 'n', m: 'người (làm / nhận hành động)', ex: 'supervisor, employee, applicant, resident, technician', root: 'supervise, employ, apply', match: ['ee', 'ian', 'or'] },
  { suf: '-ize / -ise', pos: 'v', m: 'làm cho trở thành', ex: 'organize, finalize, prioritize', root: 'organ, final, priority', match: ['ize', 'ise'] },
  { suf: '-ify / -fy', pos: 'v', m: 'khiến trở thành', ex: 'verify, simplify, notify', root: 'simple', match: ['ify'] },
  { suf: '-ate', pos: 'v', m: 'làm cho có tính chất', ex: 'evaluate, allocate, obligate', root: 'value', match: ['ate'], warn: 'Cẩn thận: accurate, appropriate, fortunate là tính từ; candidate, certificate là danh từ.' },
  { suf: '-en (cuối) / en-, em- (đầu)', pos: 'v', m: 'làm cho trở nên', ex: 'strengthen, widen, ensure, enable', root: 'strength, wide, sure, able', match: ['en'] },
  { suf: '-ive', pos: 'adj', m: 'có xu hướng, có tính chất', ex: 'productive, competitive, effective', root: 'produce, compete, effect', match: ['ive'], warn: 'Danh từ đuôi -ive: representative, executive, objective, alternative, initiative, incentive.' },
  { suf: '-able / -ible', pos: 'adj', m: 'có thể được …', ex: 'affordable, reliable, flexible', root: 'afford, rely, flex', match: ['able', 'ible'] },
  { suf: '-ful', pos: 'adj', m: 'đầy, có nhiều', ex: 'successful, helpful, careful', root: 'success, help, care', match: ['ful'] },
  { suf: '-less', pos: 'adj', m: 'không có', ex: 'careless, wireless, useless', root: 'care, wire, use', match: ['less'] },
  { suf: '-ous / -ious', pos: 'adj', m: 'có tính chất', ex: 'various, numerous, previous', root: 'vary, number', match: ['ous'] },
  { suf: '-al / -ical', pos: 'adj', m: 'thuộc về', ex: 'annual, financial, technical', root: 'finance, technic', match: ['al'], warn: 'Danh từ đuôi -al: approval, proposal, arrival, rental, renewal, referral.' },
  { suf: '-ic', pos: 'adj', m: 'thuộc về', ex: 'economic, specific, strategic', root: 'economy, strategy', match: ['ic'], warn: 'Danh từ đuôi -ic: logic, traffic, clinic, public (n/adj).' },
  { suf: '-ent / -ant', pos: 'adj', m: 'có tính chất, đang ở trạng thái', ex: 'efficient, relevant, significant', root: 'signify', match: ['ent', 'ant'], warn: 'Cũng có thể là danh từ chỉ người: applicant, assistant, consultant, resident, client.' },
  { suf: '-ary / -ory', pos: 'adj', m: 'liên quan đến', ex: 'necessary, temporary, mandatory', root: 'necessity, temper, mandate', match: ['ary', 'ory'], warn: 'Danh từ: inventory, salary, secretary, directory, summary.' },
  { suf: '-ish / -y', pos: 'adj', m: 'hơi, giống như / có đặc tính', ex: 'childish, wealthy, healthy', root: 'child, wealth, health', match: [], warn: 'Nhiều động từ cũng kết thúc bằng -ish: establish, publish, accomplish, finish.' },
  { suf: '-ed / -ing (phân từ)', pos: 'adj', m: '-ed: cảm thấy; -ing: gây ra', ex: 'satisfied / satisfying, interested / interesting', root: 'satisfy, interest', match: [] },
  { suf: '-ly', pos: 'adv', m: 'cách thức, mức độ, tần suất', ex: 'promptly, currently, frequently', root: 'prompt, current, frequent', match: ['ly'], warn: 'Tính từ đuôi -ly: friendly, costly, timely, likely, lively, orderly.' },
  { suf: '-ward(s) / -wise', pos: 'adv', m: 'hướng tới / theo cách', ex: 'forward, upwards, otherwise', root: 'for, up, other', match: ['ward', 'wards', 'wise'] },
];

// Từ ngoại lệ hay gặp (đè lên quy tắc đuôi)
export const EXCEPTIONS = {
  friendly: 'adj', costly: 'adj', timely: 'adj', likely: 'adj', lively: 'adj', orderly: 'adj', elderly: 'adj', lovely: 'adj', lonely: 'adj', daily: 'adj', weekly: 'adj', monthly: 'adj', early: 'adj', supply: 'v', apply: 'v', reply: 'v', rely: 'v', fly: 'v',
  approval: 'n', proposal: 'n', arrival: 'n', rental: 'n', renewal: 'n', removal: 'n', referral: 'n', disposal: 'n', withdrawal: 'n', potential: 'n', professional: 'n', individual: 'n', official: 'n', manual: 'n', interval: 'n', hospital: 'n', capital: 'n', festival: 'n', signal: 'n', journal: 'n',
  representative: 'n', executive: 'n', objective: 'n', alternative: 'n', initiative: 'n', incentive: 'n', detective: 'n', directive: 'n', perspective: 'n', motive: 'n', archive: 'n',
  applicant: 'n', assistant: 'n', consultant: 'n', participant: 'n', accountant: 'n', attendant: 'n', merchant: 'n', tenant: 'n', restaurant: 'n', resident: 'n', client: 'n', agent: 'n', student: 'n', president: 'n', department: 'n', component: 'n', incident: 'n', event: 'n', percent: 'n', talent: 'n',
  accurate: 'adj', appropriate: 'adj', fortunate: 'adj', separate: 'adj', private: 'adj', moderate: 'adj', adequate: 'adj', immediate: 'adj', ultimate: 'adj', desperate: 'adj', considerate: 'adj', elaborate: 'adj', approximate: 'adj', candidate: 'n', certificate: 'n', climate: 'n', estimate: 'n', rate: 'n', debate: 'n', update: 'n',
  inventory: 'n', salary: 'n', secretary: 'n', directory: 'n', summary: 'n', territory: 'n', category: 'n', history: 'n', laboratory: 'n', library: 'n', boundary: 'n', vocabulary: 'n', anniversary: 'n', itinerary: 'n', beneficiary: 'n',
  logic: 'n', traffic: 'n', clinic: 'n', topic: 'n', music: 'n', mechanic: 'n', critic: 'n', graphic: 'n',
  often: 'adv', open: 'adj', even: 'adv', listen: 'v', happen: 'v', garden: 'n', burden: 'n', token: 'n', kitchen: 'n', citizen: 'n',
  hard: 'adj', fast: 'adj', late: 'adj', high: 'adj',
  family: 'n', assembly: 'n', ally: 'n', rally: 'n', monopoly: 'n', anomaly: 'n', butterfly: 'n',
  material: 'n', animal: 'n', terminal: 'n', principal: 'adj', total: 'adj',
  receive: 'v', perceive: 'v', deceive: 'v', arrive: 'v', survive: 'v', derive: 'v', deprive: 'v', strive: 'v', revive: 'v', drive: 'v', thrive: 'v', give: 'v', forgive: 'v',
  implement: 'v', supplement: 'n', prevent: 'v', invent: 'v', represent: 'v', present: 'adj', enhance: 'v', advance: 'v', random: 'adj',
  women: 'n', children: 'n', chicken: 'n', eleven: 'n', seven: 'n', heaven: 'n', golden: 'adj', wooden: 'adj', woolen: 'adj', sudden: 'adj', hidden: 'adj', broken: 'adj', spoken: 'adj', written: 'adj', frozen: 'adj', given: 'adj', proven: 'adj', chosen: 'adj', forbidden: 'adj', overseen: 'v',
  promise: 'v', otherwise: 'adv', expertise: 'n', exercise: 'n', enterprise: 'n', franchise: 'n', merchandise: 'n', premise: 'n', advertise: 'v', revise: 'v', supervise: 'v', surprise: 'n', size: 'n', prize: 'n',
  image: 'n', manage: 'v', encourage: 'v', engage: 'v', damage: 'n', average: 'adj', village: 'n',
  sure: 'adj', pure: 'adj', secure: 'adj', mature: 'adj', obscure: 'adj', ensure: 'v', measure: 'v', procure: 'v',
  ease: 'n', release: 'v', increase: 'v', decrease: 'v', purchase: 'v', lease: 'v',
  analyst: 'n', list: 'n', exist: 'v', assist: 'v', insist: 'v', resist: 'v', consist: 'v', persist: 'v',
  committee: 'n', guarantee: 'v', fee: 'n', degree: 'n', agree: 'v', free: 'adj', coffee: 'n',
  ship: 'v', worship: 'v', motor: 'n', color: 'n', minor: 'adj', major: 'adj', superior: 'adj', inferior: 'adj', senior: 'adj', junior: 'adj', prior: 'adj', interior: 'adj', exterior: 'adj', poor: 'adj', floor: 'n', door: 'n', for: 'prep', or: 'conj', nor: 'conj', favor: 'n', labor: 'n', behavior: 'n',
};

const POS_NAME = { n: 'Danh từ', v: 'Động từ', adj: 'Tính từ', adv: 'Trạng từ' };
export const posName = (p) => POS_NAME[p] || p;

// Đoán từ loại dựa vào đuôi. Trả về {pos, rule, exception}
export function detectSuffix(word) {
  const w = String(word || '').toLowerCase().trim();
  if (!w || /\s/.test(w)) return null;
  if (EXCEPTIONS[w]) return { pos: EXCEPTIONS[w], exception: true, rule: null };
  let best = null;
  for (const rule of SUFFIXES) {
    for (const m of rule.match) {
      if (w.length > m.length + 2 && w.endsWith(m) && (!best || m.length > best.m.length)) best = { m, rule };
    }
  }
  if (!best) {
    if (/ed$/.test(w) && w.length > 5) return { pos: 'adj', rule: SUFFIXES.find((r) => r.suf.startsWith('-ed')), guess: true };
    return null;
  }
  // -er/-or nouns are unreliable for short words; -ly after -ily etc. still adv
  return { pos: best.rule.pos, rule: best.rule, m: best.m };
}

export const POSITION_RULES = [
  { id: 'p1', pat: 'a / an / the / this / my + ___ + of / giới từ / động từ', ans: 'Danh từ', ex: 'The ___ of the new branch was delayed. → opening' },
  { id: 'p2', pat: 'a / the + ___ + Danh từ', ans: 'Tính từ', ex: 'a ___ increase → significant' },
  { id: 'p3', pat: 'a / the + ___ + Tính từ + Danh từ', ans: 'Trạng từ', ex: 'a ___ competitive price → highly' },
  { id: 'p4', pat: 'be / become / remain / seem + ___', ans: 'Tính từ', ex: 'The terms are ___. → negotiable' },
  { id: 'p5', pat: 'be + ___ + V3 / V-ing', ans: 'Trạng từ', ex: 'The office is ___ located. → conveniently' },
  { id: 'p6', pat: 'has / have / will / can + ___ + V', ans: 'Trạng từ', ex: 'The board has ___ approved it. → finally' },
  { id: 'p7', pat: 'will / can / should / must + ___ (hết chỗ cho động từ)', ans: 'Động từ nguyên mẫu', ex: 'All staff must ___ the form. → complete' },
  { id: 'p8', pat: 'to + ___', ans: 'Động từ nguyên mẫu (trừ look forward to, be committed to… + V-ing)', ex: 'We plan to ___ overseas. → expand' },
  { id: 'p9', pat: 'Giới từ + ___', ans: 'Danh từ hoặc V-ing', ex: 'before ___ the contract → signing' },
  { id: 'p10', pat: 'Chủ ngữ + ___ + tân ngữ', ans: 'Động từ chia thì', ex: 'The company ___ new staff every year. → hires' },
  { id: 'p11', pat: 'Động từ + tân ngữ + ___', ans: 'Trạng từ', ex: 'Complete the task ___. → efficiently' },
  { id: 'p12', pat: 'make / keep / find + tân ngữ + ___', ans: 'Tính từ', ex: 'Keep the room ___. → clean' },
  { id: 'p13', pat: '___, + mệnh đề (đầu câu)', ans: 'Trạng từ', ex: '___, the event was postponed. → Unfortunately' },
  { id: 'p14', pat: 'Danh từ + ___ (ghép N + N)', ans: 'Danh từ', ex: 'customer ___ → satisfaction' },
  { id: 'p15', pat: 'very / extremely / so / too + ___', ans: 'Tính từ (hoặc trạng từ nếu bổ nghĩa động từ)', ex: 'extremely ___ → busy' },
  { id: 'p16', pat: 'each / every + ___', ans: 'Danh từ số ít', ex: 'each ___ → attendee' },
];

export const ORDER = [
  {
    id: 'o-quick', title: 'Tổng hợp nhanh',
    table: [['Loại', 'Thứ tự chuẩn', 'Ví dụ'], ['Cụm danh từ', '(Det) + Adj(s) + N', 'a nice old man'], ['Cụm động từ', 'V + O / C / Adv', 'eat an apple quickly'], ['Cụm trạng từ', 'Manner + Place + Time', 'carefully at school today']],
  },
  {
    id: 'o-adj', title: 'Nhiều tính từ trước danh từ (OSASCOMP)',
    strip: ['Opinion', 'Size', 'Age', 'Shape', 'Color', 'Origin', 'Material', 'Purpose', 'Noun'],
    table: [['Thứ tự', 'Loại', 'Ví dụ'], ['1', 'Opinion – ý kiến', 'beautiful, nice, boring'], ['2', 'Size – kích thước', 'big, small, tall'], ['3', 'Age – tuổi', 'old, young, new'], ['4', 'Shape – hình dạng', 'round, square'], ['5', 'Color – màu', 'red, blue, dark'], ['6', 'Origin – nguồn gốc', 'Vietnamese, Japanese'], ['7', 'Material – chất liệu', 'wooden, plastic, cotton'], ['8', 'Purpose – mục đích', 'sleeping (bag), running (shoes)']],
    example: 'A beautiful small old round red Japanese wooden bowl. → Một cái bát gỗ tròn nhỏ, cũ, màu đỏ, đẹp, của Nhật.',
    tip: 'Mẹo nhớ: “Ông Sáu Ăn Súp Cua Ông Mập Phì” = Opinion – Size – Age – Shape – Color – Origin – Material – Purpose.',
  },
  {
    id: 'o-sent', title: 'Cấu trúc câu cơ bản',
    table: [['Cấu trúc', 'Thành phần', 'Ví dụ'], ['S + V', 'Chủ ngữ + Động từ', 'She works.'], ['S + V + O', '+ Tân ngữ', 'He eats an apple.'], ['S + V + O + O', '+ Tân ngữ gián tiếp + trực tiếp', 'She gave me a gift.'], ['S + V + C', '+ Bổ ngữ', 'He is tired.'], ['S + V + O + C', '+ Tân ngữ + Bổ ngữ', 'They made him captain.']],
  },
  {
    id: 'o-adv', title: 'Nhiều trạng từ: Cách thức → Nơi chốn → Thời gian',
    strip: ['Verb', 'Manner', 'Place', 'Time'],
    table: [['Thứ tự', 'Loại', 'Ví dụ'], ['1', 'Manner – cách thức', 'quickly, carefully'], ['2', 'Place – nơi chốn', 'here, at home'], ['3', 'Time – thời gian', 'today, at 5 p.m.']],
    example: 'She works carefully (cách thức) at home (nơi chốn) every night (thời gian).',
  },
  {
    id: 'o-np', title: 'Cụm danh từ',
    strip: ['Determiner', 'Adverb', 'Adjective', 'Noun'],
    table: [['Vị trí', 'Loại từ', 'Ví dụ'], ['1', 'Hạn định từ', 'a, the, my, this, some'], ['2', '(Trạng từ)', 'very, highly'], ['3', 'Tính từ', 'big, reliable'], ['4', 'Danh từ chính', 'supplier, report']],
    example: 'our highly reliable supplier — my new car — a beautiful house',
  },
  {
    id: 'o-be', title: 'Tính từ sau “to be” và động từ giác quan',
    table: [['Cấu trúc', 'Ví dụ'], ['S + be + Adj', 'The proposal is reasonable.'], ['S + feel / look / smell / taste / sound + Adj', 'The new design looks modern.'], ['S + become / seem / remain / stay + Adj', 'Prices remained stable.']],
    example: 'Không dùng trạng từ sau các động từ này: “looks good”, không phải “looks well” (khi nói về vẻ ngoài).',
  },
];

export const FAMILIES = [
  ['compete', 'competition, competitor', 'competitive', 'competitively'],
  ['produce', 'production, product, productivity', 'productive', 'productively'],
  ['succeed', 'success', 'successful', 'successfully'],
  ['decide', 'decision', 'decisive', 'decisively'],
  ['satisfy', 'satisfaction', 'satisfactory, satisfied', 'satisfactorily'],
  ['rely', 'reliability, reliance', 'reliable', 'reliably'],
  ['employ', 'employment, employee, employer', 'employed', '—'],
  ['apply', 'application, applicant', 'applicable', '—'],
  ['create', 'creation, creativity', 'creative', 'creatively'],
  ['expand', 'expansion', 'expansive', 'expansively'],
  ['attract', 'attraction', 'attractive', 'attractively'],
  ['persuade', 'persuasion', 'persuasive', 'persuasively'],
  ['consider', 'consideration', 'considerable, considerate', 'considerably'],
  ['depend', 'dependence', 'dependent, dependable', '—'],
  ['—', 'efficiency', 'efficient', 'efficiently'],
  ['—', 'accuracy', 'accurate', 'accurately'],
  ['strengthen', 'strength', 'strong', 'strongly'],
  ['simplify', 'simplicity', 'simple', 'simply'],
  ['verify', 'verification', 'verifiable', '—'],
  ['organize', 'organization, organizer', 'organized, organizational', '—'],
  ['inform', 'information', 'informative', 'informatively'],
  ['prefer', 'preference', 'preferable', 'preferably'],
  ['require', 'requirement', 'required', '—'],
  ['promote', 'promotion', 'promotional', '—'],
  ['profit', 'profit, profitability', 'profitable', 'profitably'],
  ['respond', 'response', 'responsive', 'responsively'],
  ['benefit', 'benefit', 'beneficial', 'beneficially'],
  ['enable', 'ability', 'able', 'ably'],
  ['—', 'confidence', 'confident', 'confidently'],
  ['extend', 'extension, extent', 'extensive', 'extensively'],
  ['signify', 'significance', 'significant', 'significantly'],
  ['convene', 'convenience', 'convenient', 'conveniently'],
  ['comply', 'compliance', 'compliant', '—'],
  ['qualify', 'qualification', 'qualified', '—'],
  ['negotiate', 'negotiation', 'negotiable', '—'],
];

export const CONFUSABLES = [
  { id: 'c1', title: 'Tính từ đuôi -ly (không phải trạng từ)', body: 'friendly, costly, timely, likely, lively, orderly, elderly, lovely. Muốn dùng như trạng từ: “in a friendly way”.', ex: 'We appreciate your timely response.' },
  { id: 'c2', title: 'Danh từ đuôi -al', body: 'approval, proposal, arrival, rental, renewal, removal, referral, disposal.', ex: 'The proposal requires the manager’s approval.' },
  { id: 'c3', title: 'Danh từ đuôi -ive', body: 'representative, executive, objective, alternative, initiative, incentive.', ex: 'A sales representative will call you.' },
  { id: 'c4', title: 'Danh từ chỉ người đuôi -ant / -ent', body: 'applicant, assistant, consultant, participant, accountant, resident, client.', ex: 'Each applicant must submit two references.' },
  { id: 'c5', title: 'Vừa là tính từ vừa là trạng từ', body: 'hard, fast, late, early, high, daily. Thêm -ly thì đổi nghĩa: hardly (hầu như không), lately (gần đây), highly (rất).', ex: 'She works hard. / She hardly works.' },
  { id: 'c6', title: '-ed hay -ing?', body: '-ed: người cảm thấy (interested, satisfied, confused). -ing: vật/việc gây ra cảm giác (interesting, satisfying, confusing).', ex: 'The satisfied customers left positive reviews about the satisfying service.' },
  { id: 'c7', title: 'economic vs economical', body: 'economic = thuộc về kinh tế; economical = tiết kiệm.', ex: 'economic growth / an economical car' },
  { id: 'c8', title: 'considerable vs considerate', body: 'considerable = đáng kể; considerate = chu đáo, biết nghĩ cho người khác.', ex: 'a considerable amount / a considerate manager' },
  { id: 'c9', title: 'successful vs successive', body: 'successful = thành công; successive = liên tiếp.', ex: 'three successive quarters of growth' },
  { id: 'c10', title: 'sensible vs sensitive', body: 'sensible = hợp lý, khôn ngoan; sensitive = nhạy cảm.', ex: 'a sensible decision / sensitive information' },
  { id: 'c11', title: 'Người – vật – hành động', body: 'employee / employer / employment; attendee / attendance; supervisor / supervision; participant / participation.', ex: 'Attendance at the meeting is mandatory for all attendees.' },
  { id: 'c12', title: 'Giới từ hay liên từ?', body: 'despite / in spite of / because of / due to / during + cụm danh từ. although / because / while + mệnh đề.', ex: 'Despite the rain… / Although it rained…' },
  { id: 'c13', title: 'comprehensive vs comprehensible', body: 'comprehensive = toàn diện; comprehensible = dễ hiểu.', ex: 'a comprehensive report written in comprehensible language' },
  { id: 'c14', title: 'dependable vs dependent', body: 'dependable = đáng tin cậy; dependent (on) = phụ thuộc vào.', ex: 'a dependable supplier / dependent on imports' },
];

export const PART5 = [
  { q: 'The ___ of the new branch has been postponed until next spring.', o: ['open', 'opening', 'opened', 'openly'], a: 1, why: 'Sau “the” và trước “of” cần danh từ → opening.' },
  { q: 'Ms. Tran gave a ___ presentation on the quarterly sales figures.', o: ['persuade', 'persuasive', 'persuasively', 'persuasion'], a: 1, why: 'Giữa “a” và danh từ “presentation” cần tính từ.' },
  { q: 'All employees must ___ the safety training by Friday.', o: ['complete', 'completion', 'completely', 'completed'], a: 0, why: 'Sau “must” là động từ nguyên mẫu.' },
  { q: 'The new software is ___ compatible with older computers.', o: ['full', 'fully', 'fullness', 'fulfill'], a: 1, why: 'Trước tính từ “compatible” cần trạng từ.' },
  { q: 'Customer ___ is the top priority of our service team.', o: ['satisfy', 'satisfied', 'satisfaction', 'satisfactory'], a: 2, why: 'Danh từ ghép “customer satisfaction”, làm chủ ngữ.' },
  { q: 'Prices at this supplier remain ___ compared with last year.', o: ['compete', 'competition', 'competitive', 'competitively'], a: 2, why: 'Sau động từ nối “remain” cần tính từ.' },
  { q: 'Please respond ___ to the client’s request for a revised estimate.', o: ['prompt', 'promptly', 'promptness', 'prompted'], a: 1, why: 'Bổ nghĩa cho động từ “respond” → trạng từ.' },
  { q: 'The manager has ___ approved the budget for the campaign.', o: ['final', 'finally', 'finalize', 'finality'], a: 1, why: 'Giữa “has” và V3 “approved” là trạng từ.' },
  { q: 'We look forward to ___ with your company again.', o: ['work', 'worked', 'working', 'works'], a: 2, why: '“look forward to” + V-ing (to là giới từ).' },
  { q: '___ the heavy rain, the conference started on time.', o: ['Although', 'Despite', 'Because', 'Unless'], a: 1, why: 'Sau chỗ trống là cụm danh từ “the heavy rain” → giới từ despite.' },
  { q: 'Applicants must submit their résumés ___ May 15.', o: ['by', 'until', 'since', 'for'], a: 0, why: '“by + mốc thời gian” = hạn chót.' },
  { q: 'Each ___ will receive a name badge at the registration desk.', o: ['attend', 'attendee', 'attendance', 'attending'], a: 1, why: '“Each” + danh từ số ít chỉ người nhận thẻ tên → attendee.' },
  { q: 'Mr. Kim prefers to review the documents ___ before signing them.', o: ['him', 'his', 'himself', 'he'], a: 2, why: 'Nhấn mạnh tự mình làm → đại từ phản thân himself.' },
  { q: 'The company plans to ___ its operations into Southeast Asia.', o: ['expand', 'expansion', 'expansive', 'expansively'], a: 0, why: '“plan to” + động từ nguyên mẫu.' },
  { q: 'The warranty does not cover damage caused by ___ use.', o: ['care', 'careful', 'careless', 'carelessly'], a: 2, why: 'Trước danh từ “use” cần tính từ; nghĩa phù hợp là careless (bất cẩn).' },
  { q: 'Our office is ___ located near the central train station.', o: ['convenient', 'convenience', 'conveniently', 'convene'], a: 2, why: 'Giữa “is” và V3 “located” là trạng từ.' },
  { q: 'The board was impressed by her ___ to solve problems quickly.', o: ['able', 'ability', 'ably', 'enable'], a: 1, why: 'Sau tính từ sở hữu “her” cần danh từ.' },
  { q: 'Please keep the meeting room ___ after use.', o: ['clean', 'cleanly', 'cleanliness', 'cleaning'], a: 0, why: '“keep + tân ngữ + tính từ”.' },
  { q: 'Neither the director ___ the assistant was available for comment.', o: ['or', 'nor', 'and', 'but'], a: 1, why: 'Cặp tương quan neither … nor.' },
  { q: 'The shipment arrived late ___ a problem at the port.', o: ['because', 'due to', 'although', 'since'], a: 1, why: 'Sau chỗ trống là cụm danh từ → due to.' },
  { q: 'Sales have increased ___ since the new product was launched.', o: ['significant', 'significance', 'significantly', 'signify'], a: 2, why: 'Bổ nghĩa cho động từ “increased” → trạng từ.' },
  { q: 'The ___ for the position must have three years of experience.', o: ['applicant', 'application', 'apply', 'applicable'], a: 0, why: 'Chủ ngữ là người “phải có kinh nghiệm” → applicant.' },
  { q: 'This year’s profits were ___ higher than last year’s.', o: ['consider', 'considerate', 'considerably', 'consideration'], a: 2, why: 'Trước tính từ so sánh “higher” cần trạng từ.' },
  { q: 'The training session was so ___ that everyone stayed until the end.', o: ['interest', 'interested', 'interesting', 'interestingly'], a: 2, why: 'Buổi học gây hứng thú → -ing.' },
  { q: 'Employees who are ___ for the bonus will be notified by e-mail.', o: ['eligible', 'eligibility', 'eligibly', 'elect'], a: 0, why: 'Sau “are” cần tính từ: be eligible for.' },
  { q: 'Mr. Lee will manage the project ___ Ms. Park is on leave.', o: ['during', 'while', 'despite', 'because of'], a: 1, why: 'Sau chỗ trống là mệnh đề (Ms. Park is…) → liên từ while.' },
  { q: 'The new policy will take effect ___ January 1.', o: ['at', 'in', 'on', 'since'], a: 2, why: 'Ngày cụ thể dùng “on”.' },
  { q: 'We need a ___ supplier who can deliver on time.', o: ['rely', 'reliable', 'reliably', 'reliance'], a: 1, why: 'Giữa “a” và danh từ “supplier” cần tính từ.' },
  { q: 'The marketing team worked ___ to meet the deadline.', o: ['hard', 'hardly', 'hardness', 'harden'], a: 0, why: '“hard” vừa là tính từ vừa là trạng từ; “hardly” nghĩa là hầu như không.' },
  { q: '___, the keynote speaker’s flight was cancelled.', o: ['Unfortunate', 'Unfortunately', 'Fortune', 'Unfortunateness'], a: 1, why: 'Đầu câu + dấu phẩy, bổ nghĩa cả câu → trạng từ.' },
  { q: 'She bought a ___ table for the lobby.', o: ['lovely small round wooden', 'small lovely wooden round', 'round small lovely wooden', 'wooden lovely small round'], a: 0, why: 'Thứ tự: Opinion (lovely) – Size (small) – Shape (round) – Material (wooden).' },
  { q: 'They moved into a ___ office building.', o: ['big new beautiful', 'beautiful big new', 'new beautiful big', 'beautiful new big'], a: 1, why: 'Opinion (beautiful) – Size (big) – Age (new).' },
  { q: 'The staff completed the inventory ___.', o: ['carefully in the warehouse yesterday', 'yesterday carefully in the warehouse', 'in the warehouse yesterday carefully', 'carefully yesterday in the warehouse'], a: 0, why: 'Trạng từ: Cách thức – Nơi chốn – Thời gian.' },
  { q: 'The factory produces ___ plastic containers.', o: ['white small cheap', 'cheap small white', 'small cheap white', 'white cheap small'], a: 1, why: 'Opinion (cheap) – Size (small) – Color (white) – Material (plastic).' },
];

// Thẻ ngữ pháp cho lặp lại ngắt quãng
export function grammarCards() {
  const cards = [];
  for (const s of SUFFIXES) {
    cards.push({ id: 'suf:' + s.suf, front: `Đuôi ${s.suf} thường là loại từ gì?`, back: `${posName(s.pos)} — ${s.m}\nVí dụ: ${s.ex}${s.warn ? '\nLưu ý: ' + s.warn : ''}` });
  }
  for (const r of POSITION_RULES) cards.push({ id: 'pos:' + r.id, front: `Chỗ trống: ${r.pat}\n→ cần loại từ gì?`, back: `${r.ans}\nVí dụ: ${r.ex}` });
  for (const c of CONFUSABLES) cards.push({ id: 'conf:' + c.id, front: `Dễ nhầm: ${c.title}`, back: `${c.body}\nVí dụ: ${c.ex}` });
  for (const o of ORDER) if (o.strip) cards.push({ id: 'ord:' + o.id, front: `Thứ tự: ${o.title}?`, back: `${o.strip.join(' → ')}${o.example ? '\nVí dụ: ' + o.example : ''}${o.tip ? '\n' + o.tip : ''}` });
  for (const p of POS) cards.push({ id: 'posfn:' + p.key, front: `${p.name} (${p.en}) đứng ở đâu trong câu?`, back: p.positions.slice(0, 4).map((x) => '• ' + x[0] + ': ' + x[1]).join('\n') });
  return cards;
}
