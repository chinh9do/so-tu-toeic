// Bài đọc song ngữ có sẵn (viết riêng cho app, bám theo chủ đề trong sổ từ của bạn).
export const BUILTIN_READINGS = [
  {
    id: 'b-contracts', topic: 'Contracts', level: 'B1', title: 'Before You Sign a Service Agreement',
    paras: [
      { en: 'Before you sign a service agreement, read every provision carefully. A good contract will specify what each party must do and when they must do it.', vi: 'Trước khi ký một hợp đồng dịch vụ, hãy đọc kỹ từng điều khoản. Một hợp đồng tốt sẽ nêu rõ mỗi bên phải làm gì và khi nào phải làm.' },
      { en: 'Pay attention to the cancellation terms. Some companies charge a fee if you cancel with less than 30 days’ notice, while others obligate you to stay for a full year.', vi: 'Hãy chú ý đến điều khoản huỷ hợp đồng. Một số công ty tính phí nếu bạn huỷ mà báo trước dưới 30 ngày, trong khi số khác buộc bạn phải gắn bó trọn một năm.' },
      { en: 'If a problem arises, both sides should try to resolve it through discussion. Most disputes can be settled without going to court, as long as everyone agrees to abide by the original terms.', vi: 'Nếu có vấn đề phát sinh, hai bên nên cố gắng giải quyết qua thảo luận. Hầu hết tranh chấp có thể được dàn xếp mà không cần ra toà, miễn là mọi người đồng ý tuân theo các điều khoản ban đầu.' },
      { en: 'Finally, ask for a written assurance of anything the salesperson promised verbally. If it is not in the contract, it will be difficult to determine who is responsible later.', vi: 'Cuối cùng, hãy yêu cầu cam kết bằng văn bản cho bất cứ điều gì nhân viên bán hàng đã hứa miệng. Nếu điều đó không có trong hợp đồng, sau này sẽ rất khó xác định ai chịu trách nhiệm.' },
    ],
  },
  {
    id: 'b-marketing', topic: 'Marketing', level: 'B1', title: 'How a Small Café Won New Customers',
    paras: [
      { en: 'When a large coffee chain opened across the street, the owners of a small café knew the competition would be tough. They could not compare with the chain on price, so they decided to attract customers in a different way.', vi: 'Khi một chuỗi cà phê lớn khai trương ở bên kia đường, chủ của một quán cà phê nhỏ biết rằng sự cạnh tranh sẽ rất khốc liệt. Họ không thể so với chuỗi lớn về giá, nên quyết định thu hút khách hàng theo một cách khác.' },
      { en: 'Instead of following every new fad, they focused on quality and a friendly atmosphere. They asked regular customers for feedback and used it as inspiration for a small seasonal menu.', vi: 'Thay vì chạy theo mọi trào lưu mới, họ tập trung vào chất lượng và bầu không khí thân thiện. Họ xin ý kiến của khách quen và dùng chúng làm nguồn cảm hứng cho một thực đơn nhỏ theo mùa.' },
      { en: 'Their most productive idea was a simple loyalty card. It took little persuasion to convince people to come back, and customer satisfaction scores rose within three months.', vi: 'Ý tưởng hiệu quả nhất của họ là một thẻ khách hàng thân thiết đơn giản. Không cần thuyết phục nhiều để khách quay lại, và điểm hài lòng của khách tăng lên chỉ trong ba tháng.' },
      { en: 'Currently, the café markets itself mainly through word of mouth and social media, and it consumes far less of its budget on advertising than before.', vi: 'Hiện nay, quán tự quảng bá chủ yếu qua truyền miệng và mạng xã hội, và chi cho quảng cáo ít hơn nhiều so với trước đây.' },
    ],
  },
  {
    id: 'b-warranties', topic: 'Warranties', level: 'B1', title: 'What Your Warranty Really Covers',
    paras: [
      { en: 'Most electronics come with a one-year warranty, but many buyers never read what it actually covers. A typical warranty will protect you against defects in materials and workmanship, not against accidents.', vi: 'Hầu hết đồ điện tử đi kèm bảo hành một năm, nhưng nhiều người mua chưa bao giờ đọc nó thực sự bao gồm những gì. Một chế độ bảo hành điển hình bảo vệ bạn trước lỗi vật liệu và lỗi sản xuất, chứ không phải tai nạn.' },
      { en: 'Manufacturers frequently require proof of purchase before they repair or replace a product. Keep your receipt in a safe place, and note the date the warranty will expire.', vi: 'Nhà sản xuất thường yêu cầu bằng chứng mua hàng trước khi sửa chữa hoặc thay thế sản phẩm. Hãy cất hoá đơn ở nơi an toàn và ghi lại ngày bảo hành hết hạn.' },
      { en: 'Consider the consequences of opening the device yourself. Even a small repair by an unauthorized technician can cancel your coverage.', vi: 'Hãy cân nhắc hậu quả của việc tự mở thiết bị. Ngay cả một lần sửa nhỏ bởi kỹ thuật viên không được uỷ quyền cũng có thể làm mất quyền bảo hành.' },
      { en: 'A company with a good reputation will keep its promise and handle claims quickly. Before you buy, compare the warranty terms across a variety of brands.', vi: 'Một công ty có uy tín sẽ giữ lời hứa và xử lý yêu cầu bảo hành nhanh chóng. Trước khi mua, hãy so sánh điều khoản bảo hành của nhiều thương hiệu khác nhau.' },
    ],
  },
  {
    id: 'b-planning', topic: 'Business Planning', level: 'B1+', title: 'Writing a Simple Business Plan',
    paras: [
      { en: 'A business plan does not need to be long, but it must address a few key questions: what you will offer, who your customers are, and how you will reach them.', vi: 'Một kế hoạch kinh doanh không cần dài, nhưng phải giải quyết vài câu hỏi then chốt: bạn sẽ cung cấp gì, khách hàng của bạn là ai và bạn sẽ tiếp cận họ như thế nào.' },
      { en: 'Start by gathering information about the market. Evaluate your competitors and look for gaps that your product could fill.', vi: 'Hãy bắt đầu bằng việc thu thập thông tin về thị trường. Đánh giá các đối thủ và tìm những khoảng trống mà sản phẩm của bạn có thể lấp đầy.' },
      { en: 'Next, develop a clear strategy and identify the main risks. A plan that demonstrates how you will avoid or reduce those risks is far more convincing to investors.', vi: 'Tiếp theo, xây dựng một chiến lược rõ ràng và xác định các rủi ro chính. Một kế hoạch cho thấy bạn sẽ tránh hoặc giảm thiểu những rủi ro đó thuyết phục nhà đầu tư hơn nhiều.' },
      { en: 'Finally, review the plan every few months. Markets change, and updating your plan will strengthen your business over time.', vi: 'Cuối cùng, hãy xem lại kế hoạch vài tháng một lần. Thị trường thay đổi, và việc cập nhật kế hoạch sẽ giúp doanh nghiệp của bạn vững mạnh hơn theo thời gian.' },
    ],
  },
  {
    id: 'b-conferences', topic: 'Conferences', level: 'B1', title: 'Getting the Most Out of a Conference',
    paras: [
      { en: 'Large industry conferences can be overcrowded and confusing. Register early, because popular sessions fill up quickly and hotels near the location may not be able to accommodate late guests.', vi: 'Các hội nghị lớn trong ngành có thể quá đông và dễ gây rối. Hãy đăng ký sớm, vì các phiên phổ biến kín chỗ rất nhanh và khách sạn gần địa điểm có thể không đủ chỗ cho khách đến muộn.' },
      { en: 'Before you attend, select the sessions that matter most to your work and make travel arrangements in advance.', vi: 'Trước khi tham dự, hãy chọn những phiên quan trọng nhất cho công việc của bạn và sắp xếp việc đi lại từ trước.' },
      { en: 'Do not just listen — take part in discussions and ask questions. Conferences are one of the best places to meet people from other companies and professional associations.', vi: 'Đừng chỉ ngồi nghe — hãy tham gia thảo luận và đặt câu hỏi. Hội nghị là một trong những nơi tốt nhất để gặp gỡ người của các công ty và hiệp hội nghề nghiệp khác.' },
      { en: 'Afterwards, get in touch with the contacts you made within a week, while the conversation is still fresh in their minds.', vi: 'Sau đó, hãy liên lạc với những người bạn đã quen trong vòng một tuần, khi cuộc trò chuyện vẫn còn mới trong trí nhớ của họ.' },
    ],
  },
  {
    id: 'b-recruiting', topic: 'Job Advertising and Recruiting', level: 'B1+', title: 'Writing a Job Ad That Works',
    paras: [
      { en: 'Recruiting the right candidate can be time-consuming, so a well-written job advertisement is worth the effort. Begin with a short profile of the company and the role.', vi: 'Tuyển đúng ứng viên có thể tốn nhiều thời gian, vì vậy một mẩu tin tuyển dụng viết tốt rất đáng công sức. Hãy bắt đầu bằng phần giới thiệu ngắn về công ty và vị trí.' },
      { en: 'List the qualifications that are truly necessary, and separate them from skills that would simply be nice to have. Too many requirements may discourage good applicants from applying.', vi: 'Liệt kê những bằng cấp, điều kiện thực sự cần thiết và tách chúng khỏi các kỹ năng chỉ là “có thì tốt”. Quá nhiều yêu cầu có thể khiến ứng viên giỏi ngại nộp đơn.' },
      { en: 'Be clear about the salary. A salary commensurate with experience is attractive, but a specific range helps candidates decide whether the job is a good match.', vi: 'Hãy nói rõ về mức lương. Mức lương tương xứng với kinh nghiệm thì hấp dẫn, nhưng một khoảng lương cụ thể giúp ứng viên quyết định công việc có phù hợp hay không.' },
      { en: 'Finally, explain how to submit an application and when candidates can expect a reply. A good process brings together the right people quickly.', vi: 'Cuối cùng, hãy giải thích cách nộp hồ sơ và khi nào ứng viên có thể nhận phản hồi. Một quy trình tốt giúp nhanh chóng kết nối đúng người.' },
    ],
  },
];

// 50 chủ đề trong “600 Essential Words for the TOEIC” — dùng để gợi ý sửa tên chủ đề khi nhập Excel.
export const TOEIC_TOPICS = [
  'Contracts', 'Marketing', 'Warranties', 'Business Planning', 'Conferences', 'Computers and the Internet', 'Office Technology', 'Office Procedures', 'Electronics', 'Correspondence',
  'Job Advertising and Recruiting', 'Applying and Interviewing', 'Hiring and Training', 'Salaries and Benefits', 'Promotions, Pensions, and Awards', 'Shopping', 'Ordering Supplies', 'Shipping', 'Invoices', 'Inventory',
  'Banking', 'Accounting', 'Investments', 'Taxes', 'Financial Statements', 'Property and Departments', 'Board Meetings and Committees', 'Quality Control', 'Product Development', 'Renting and Leasing',
  'Selecting a Restaurant', 'Eating Out', 'Ordering Lunch', 'Cooking as a Career', 'Events', 'General Travel', 'Airlines', 'Trains', 'Hotels', 'Car Rentals',
  'Movies', 'Theater', 'Music', 'Museums', 'Media', 'Doctor’s Office', 'Dentist’s Office', 'Health Insurance', 'Hospitals', 'Pharmacy',
];
