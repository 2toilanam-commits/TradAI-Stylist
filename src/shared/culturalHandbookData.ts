/**
 * Verified Vietnamese Heritage & Contemporary Wardrobe Handbook Repository
 *
 * Single static knowledge source shared across:
 *  - Studio Phối Đồ (ItemDetailView, CulturalInsightCard, Cẩm nang văn hóa modal)
 *  - Cảm Hứng Di Sản (InspirationGallery)
 *  - Gợi Ý Nhanh (StyleBuilder)
 *  - AI Stylist / Copilot / Scanner (stylingRuleEngine.ts & server.ts)
 *
 * Academic Integrity Policy:
 *  - All heritage entries are grounded exclusively in directly accessed museum,
 *    government, UNESCO, or official Vietnamese press/institutional sources.
 *  - Zero runtime Gemini API or web search calls are triggered when browsing
 *    item details or reading the handbook.
 *  - Modern fashion pieces are strictly classified as modern without fabricated
 *    historical or cultural claims.
 *  - Heritage-inspired items explicitly distinguish motif history from modern
 *    garment construction.
 */

import type {
  FashionItem,
  GarmentType,
  HandbookEntry,
  HeritageClassification,
  VerifiedReference,
  VerifiedSourceType,
  VerificationStatus,
} from '../types.ts';

interface RawVerifiedSource {
  id: string;
  title: string;
  authorOrOrg: string;
  year?: string;
  url: string;
  sourceType: VerifiedSourceType;
  note?: string;
}

/**
 * Registry of directly accessed and verified institutional sources.
 * Publication years are recorded ONLY when explicitly verified on the source page.
 */
export const VERIFIED_SOURCE_CATALOG: Record<string, RawVerifiedSource> = {
  btls_yphuc_nguyen: {
    id: 'btls_yphuc_nguyen',
    title: 'Y phục thời Nguyễn tại Bảo tàng Lịch sử quốc gia',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/vi/Articles/3096/18741/y-phuc-thoi-nguyen-tai-bao-tang-lich-su-quoc-gia.html',
    sourceType: 'museum',
    note: 'Tư liệu sưu tập hiện vật y phục cung đình, áo tấc, bổ phục cổ giao lĩnh và cổ bàn lĩnh thời Nguyễn.',
  },
  btls_trangphuc_cungdinh: {
    id: 'btls_trangphuc_cungdinh',
    title: 'Trang phục cung đình triều Nguyễn',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/vi/Articles/3096/18303/trang-phuc-cung-djinh-trieu-nguyen.html',
    sourceType: 'museum',
    note: 'Quy định phân cấp chất liệu, màu sắc, kiểu may và nguồn lụa gấm cung đình thời Nguyễn.',
  },
  btls_long_phung: {
    id: 'btls_long_phung',
    title: 'Long Phụng Trình Tường',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/VI/Articles/3101/18620/long-phung-trinh-tuong.html',
    sourceType: 'museum',
    note: 'Khảo tả họa tiết rồng, phượng trên trang phục hoàng gia triều Nguyễn dẫn từ Khâm định Đại Nam hội điển sự lệ.',
  },
  btls_tiepnhan_nguthan: {
    id: 'btls_tiepnhan_nguthan',
    title: 'Bảo tàng Lịch sử quốc gia tiếp nhận áo dài ngũ thân truyền thống',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    year: '2021',
    url: 'https://baotanglichsu.vn/vi/Articles/3090/72685/bao-tang-lich-su-quoc-gia-tiep-nhan-ao-dai-ngu-than-truyen-thong.html',
    sourceType: 'museum',
    note: 'Ghi nhận hoạt động lưu giữ, trưng bày hiện vật áo dài ngũ thân tay chẽn truyền thống tại bảo tàng.',
  },
  btpn_nguthan: {
    id: 'btpn_nguthan',
    title: 'Áo dài ngũ thân - Hành trình trở lại',
    authorOrOrg: 'Bảo tàng Phụ nữ Nam Bộ',
    url: 'https://baotangphunu.com/4266-2/',
    sourceType: 'museum',
    note: 'Tư liệu về cải cách trang phục năm 1744 dưới thời Võ Vương Nguyễn Phúc Khoát, cấu trúc 5 thân và 2 kiểu tay chẽn – tay thụng.',
  },
  btpn_aodai: {
    id: 'btpn_aodai',
    title: 'Bộ sưu tập áo dài phụ nữ Việt Nam',
    authorOrOrg: 'Bảo tàng Phụ nữ Nam Bộ',
    url: 'https://baotangphunu.com/b-su-tp-ao-dai-ph-n-vit-nam/',
    sourceType: 'museum',
    note: 'Tiến trình phát triển áo dài từ thế kỷ XVIII đến mốc cách tân năm 1932 của họa sĩ Cát Tường và Lê Phổ.',
  },
  bcp_aodai_hue: {
    id: 'bcp_aodai_hue',
    title: 'Tri thức may, mặc áo dài Huế là di sản phi vật thể quốc gia',
    authorOrOrg: 'Báo Điện tử Chính phủ',
    year: '2024',
    url: 'https://baochinhphu.vn/tri-thuc-may-mac-ao-dai-hue-duoc-cong-nhan-di-san-phi-vat-the-quoc-gia-102240812174500834.htm',
    sourceType: 'government',
    note: 'Quyết định số 2320/QĐ-BVHTTDL công bố "Tri thức may, mặc áo dài Huế" vào Danh mục Di sản văn hóa phi vật thể quốc gia.',
  },
  bvhttdl_nhatbinh: {
    id: 'bvhttdl_nhatbinh',
    title: '2 cổ vật triều Nguyễn có giá kỷ lục ở sàn đấu giá quốc tế sẽ được hiến tặng cho Thừa Thiên Huế',
    authorOrOrg: 'Cổng Thông tin Điện tử Bộ Văn hóa, Thể thao và Du lịch',
    year: '2022',
    url: 'https://bvhttdl.gov.vn/2-co-vat-trieu-nguyen-co-gia-ky-luc-o-san-dau-gia-quoc-te-se-duoc-hien-tang-cho-thua-thien-hue-20220402095846491.htm',
    sourceType: 'government',
    note: 'Tư liệu chính thức về cổ vật áo Nhật Bình lụa thêu thế kỷ XIX được hồi hương và hiến tặng cho tỉnh Thừa Thiên Huế.',
  },
  vnanet_phucdung_nguyen: {
    id: 'vnanet_phucdung_nguyen',
    title: 'Phục dựng trang phục người Việt thời Nguyễn',
    authorOrOrg: 'Báo Ảnh Việt Nam (Thông tấn xã Việt Nam)',
    year: '2022',
    url: 'https://vietnam.vnanet.vn/vietnamese/long-form/phuc-dung-trang-phuc-nguoi-viet-thoi-nguyen-290763.html',
    sourceType: 'press_official',
    note: 'Tư liệu hiện vật áo Nhật Bình lễ phục triều đình ban tặng Nhất phẩm phu nhân thời Nguyễn và hoạt động nghiên cứu phục dựng.',
  },
  vnanet_aotac: {
    id: 'vnanet_aotac',
    title: 'Áo Tấc hồi sinh',
    authorOrOrg: 'Báo Ảnh Việt Nam (Thông tấn xã Việt Nam)',
    year: '2022',
    url: 'https://vietnam.vnanet.vn/vietnamese/tin-tuc/ao-tac-hoi-sinh-277754.html',
    sourceType: 'press_official',
    note: 'Giới thiệu áo Tấc (áo ngũ thân tay rộng / áo lễ) từ cải cách trang phục thời chúa Nguyễn Phúc Khoát đến đời sống đương đại.',
  },
  nd_hoisinh_cophuc: {
    id: 'nd_hoisinh_cophuc',
    title: 'Những người trẻ hồi sinh trang phục truyền thống',
    authorOrOrg: 'Báo Nhân Dân',
    year: '2024',
    url: 'https://nhandan.vn/nhung-nguoi-tre-hoi-sinh-trang-phuc-truyen-thong-post798165.html',
    sourceType: 'press_official',
    note: 'Ghi nhận phong trào tìm hiểu, phục dựng cổ phục Việt và ứng dụng chất liệu tơ lụa truyền thống trong đời sống hiện nay.',
  },
  btls_quanho: {
    id: 'btls_quanho',
    title: 'Quan ho Bac Ninh folk song – Intangible Cultural Heritage of Humanity',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/en/Articles/1530/54478/quan-ho-bac-ninh-folk-song-intangible-cultural-heritage-of-humanity.html',
    sourceType: 'museum',
    note: 'Tư liệu bảo tàng về không gian văn hóa 49 làng Quan họ Kinh Bắc và hình thức sinh hoạt nghệ thuật truyền thống.',
  },
  unesco_quanho: {
    id: 'unesco_quanho',
    title: 'Quan Họ Bắc Ninh folk songs (Representative List of the Intangible Cultural Heritage of Humanity)',
    authorOrOrg: 'UNESCO',
    year: '2009',
    url: 'https://ich.unesco.org/en/RL/quan-ho-bac-ninh-folk-songs-00183',
    sourceType: 'unesco',
    note: 'Hồ sơ UNESCO công nhận Dân ca Quan họ Bắc Ninh năm 2009 (gắn với bối cảnh trình diễn áo tứ thân và nón quai thao của liền chị).',
  },
  pvn_non_quaithao: {
    id: 'pvn_non_quaithao',
    title: 'Chiếc nón quai thao của phụ nữ Việt',
    authorOrOrg: 'Báo Phụ nữ Việt Nam (Hội Liên hiệp Phụ nữ Việt Nam)',
    year: '2017',
    url: 'https://phunuvietnam.vn/chiec-non-quai-thao-cua-phu-nu-viet-31074.htm',
    sourceType: 'press_official',
    note: 'Khảo tả cấu trúc nón thúng làng Chuông kết hợp dây quai thao dệt lụa làng Triều Khúc và áo tứ thân vùng Kinh Bắc.',
  },
  btlsqs_baba: {
    id: 'btlsqs_baba',
    title: 'Bảo tàng Phụ nữ Nam Bộ kể chuyện chiếc áo bà ba',
    authorOrOrg: 'Bảo tàng Lịch sử Quân sự Việt Nam (Bộ Quốc phòng)',
    url: 'https://btlsqsvn.mod.gov.vn/tin-tuc/chi-tiet/bao-tang-phu-nu-nam-bo-ke-chuyen-chiec-ao-ba-ba-0bd3ffe0-5dc5-4beb-b23d-b9ecc9bb0f28',
    sourceType: 'museum',
    note: 'Tư liệu về trưng bày chuyên đề "Chiếc áo bà ba – Đượm tình phương Nam" tại Bảo tàng Phụ nữ Nam Bộ.',
  },
  huegov_nonla: {
    id: 'huegov_nonla',
    title: 'Làng nghề Nón lá',
    authorOrOrg: 'Cổng Thông tin Điện tử tỉnh Thừa Thiên Huế (nay là TP. Huế)',
    year: '2017',
    url: 'https://hue.gov.vn/Chuyen-trang/Su-kien-noi-bat-hang-nam/Nam-2017/Festival-nghe-truyen-thong-Hue-2017/Chi-tiet/tb/Lang-nghe-Non-la-431266',
    sourceType: 'government',
    note: 'Giới thiệu làng nghề chằm nón lá truyền thống xứ Huế và giá trị biểu tượng văn hóa Việt Nam.',
  },
  nd_khanxep: {
    id: 'nd_khanxep',
    title: 'Từng vòng khăn giữ nghề làng Giáp Nhất',
    authorOrOrg: 'Báo Nhân Dân',
    year: '2023',
    url: 'https://nhandan.vn/tung-vong-khan-giu-nghe-lang-giap-nhat-post745502.html',
    sourceType: 'press_official',
    note: 'Tư liệu về nghề làm khăn xếp truyền thống tại thôn Giáp Nhất (Nam Trực, Nam Định), phân loại khăn nam/nữ và kỹ thuật xếp nếp chữ "nhân".',
  },
  bvhttdl_lua_vanphuc: {
    id: 'bvhttdl_lua_vanphuc',
    title: 'Hà Nội chính thức công nhận điểm du lịch Làng nghề dệt lụa Vạn Phúc - Hà Đông',
    authorOrOrg: 'Cổng Thông tin Điện tử Bộ Văn hóa, Thể thao và Du lịch',
    url: 'https://bvhttdl.gov.vn/ha-noi-chinh-thuc-cong-nhan-diem-du-lich-lang-nghe-det-lua-van-phuc-ha-dong.htm',
    sourceType: 'government',
    note: 'Thông tin chính thức về làng nghề dệt lụa truyền thống lâu đời Vạn Phúc (Hà Đông, Hà Nội).',
  },
  vnanet_guocmoc: {
    id: 'vnanet_guocmoc',
    title: 'Vang danh Guốc mộc Bình Nhâm',
    authorOrOrg: 'Báo Ảnh Việt Nam (Thông tấn xã Việt Nam)',
    year: '2023',
    url: 'https://vietnam.vnanet.vn/vietnamese/long-form/vang-danh-guoc-moc-binh-nham-339898.html',
    sourceType: 'press_official',
    note: 'Lịch sử hơn 100 năm nghề làm guốc mộc truyền thống Bình Nhâm (Bình Dương) và sự gắn bó với trang phục Việt.',
  },
  bcp_sonmai: {
    id: 'bcp_sonmai',
    title: 'Nghề sơn mài ở Tương Bình Hiệp, Bình Dương là DSVH phi vật thể quốc gia',
    authorOrOrg: 'Báo Điện tử Chính phủ',
    year: '2016',
    url: 'https://baochinhphu.vn/nghe-son-mai-o-tuong-binh-hiep-binh-duong-la-dsvh-phi-vat-the-quoc-gia-102200785.htm',
    sourceType: 'government',
    note: 'Công nhận Nghề sơn mài ở Tương Bình Hiệp vào Danh mục Di sản văn hóa phi vật thể quốc gia theo QĐ 1328/QĐ-BVHTTDL.',
  },
  vnanet_quat_changson: {
    id: 'vnanet_quat_changson',
    title: 'Quạt giấy Chàng Sơn',
    authorOrOrg: 'Báo Ảnh Việt Nam (Thông tấn xã Việt Nam)',
    year: '2015',
    url: 'https://vietnam.vnanet.vn/vietnamese/tin-tuc/quat-giay-chang-son-83492.html',
    sourceType: 'press_official',
    note: 'Quy trình ngâm tre, chẻ nan và dán quạt giấy truyền thống hàng trăm năm tại làng Chàng Sơn (Thạch Thất, Hà Nội).',
  },
  bcp_coi_kimson: {
    id: 'bcp_coi_kimson',
    title: 'Nghề cói Kim Sơn trở thành di sản văn hóa phi vật thể quốc gia',
    authorOrOrg: 'Báo Điện tử Chính phủ',
    year: '2024',
    url: 'https://baochinhphu.vn/nghe-coi-kim-son-tro-thanh-di-san-van-hoa-phi-vat-the-quoc-gia-10224050214362784.htm',
    sourceType: 'government',
    note: 'Ghi danh Nghề cói Kim Sơn (Ninh Bình) vào Danh mục Di sản văn hóa phi vật thể quốc gia và ứng dụng đan sản phẩm cói thủ công.',
  },
  btls_trongdong_ngoclu: {
    id: 'btls_trongdong_ngoclu',
    title: 'Giới thiệu bảo vật quốc gia: 1. Trống đồng Ngọc Lũ - hiện vật tiêu biểu nhất của nền văn hóa Đông Sơn',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/vi/Articles/1001/13602/gioi-thieu-bao-vat-quoc-gia-1-trong-djong-ngoc-lu-hien-vat-tieu-bieu-nhat-cua-nen-van-hoa-djong-son.html',
    sourceType: 'museum',
    note: 'Mô tả khoa học bảo vật quốc gia Trống đồng Ngọc Lũ (loại Heger I): ngôi sao 14 cánh giữa mặt trống, họa tiết lông công và 16 vành hoa văn.',
  },
  btls_gom_chudau: {
    id: 'btls_gom_chudau',
    title: 'Gốm Chu Đậu, tinh hoa văn hóa Việt',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/vi/Articles/3091/6363/gom-chu-djau-tinh-hoa-van-hoa-viet.html',
    sourceType: 'museum',
    note: 'Tư liệu về nghệ thuật gốm hoa lam Chu Đậu (Hải Dương) phát triển rực rỡ từ thế kỷ XIV–XVI.',
  },
  btls_gom_battrang: {
    id: 'btls_gom_battrang',
    title: 'Gốm cổ Bát Tràng trưng bày tại Bảo tàng Lịch sử quốc gia',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    year: '2023',
    url: 'https://baotanglichsu.vn/vi/Articles/3096/73977/gom-co-bat-trang-trung-bay-tai-bao-tang-lich-su-quoc-gia.html',
    sourceType: 'museum',
    note: 'Giới thiệu lịch sử trung tâm gốm cổ Bát Tràng từ thế kỷ XIV và các dòng gốm trưng bày tại Bảo tàng Lịch sử Quốc gia.',
  },
  btls_tuquy_truc: {
    id: 'btls_tuquy_truc',
    title: 'Về bộ tranh Tứ quý: Tùng-Cúc-Trúc-Mai',
    authorOrOrg: 'Bảo tàng Lịch sử Quốc gia',
    url: 'https://baotanglichsu.vn/vi/Articles/2001/66905/ve-bo-tranh-tu-quy-tung-cuc-truc-mai.html',
    sourceType: 'museum',
    note: 'Ý nghĩa biểu tượng bốn loài cây Tùng – Cúc – Trúc – Mai tượng trưng bốn mùa và khí phách quân tử trong mỹ thuật truyền thống.',
  },
};

function buildRefs(...keys: Array<keyof typeof VERIFIED_SOURCE_CATALOG>): VerifiedReference[] {
  return keys.map((key, idx) => {
    const src = VERIFIED_SOURCE_CATALOG[key];
    return {
      ...src,
      index: idx + 1,
    };
  });
}

export const CLASSIFICATION_META: Record<
  HeritageClassification,
  {
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  traditional: {
    label: 'Trang phục truyền thống',
    shortLabel: 'Truyền thống',
    description: 'Di sản trang phục, phụ kiện hoặc thủ công truyền thống có căn cứ lịch sử – văn hóa Việt Nam.',
  },
  modernized: {
    label: 'Trang phục cách tân',
    shortLabel: 'Cách tân',
    description: 'Thiết kế đương đại kế thừa yếu tố cấu trúc/nghề truyền thống kết hợp sáng tạo hiện đại.',
  },
  heritage_inspired: {
    label: 'Lấy cảm hứng từ di sản',
    shortLabel: 'Cảm hứng di sản',
    description: 'Sản phẩm thời trang hiện đại mượn họa tiết hoặc chi tiết gợi nhắc mỹ thuật di sản Việt Nam.',
  },
  modern: {
    label: 'Trang phục hiện đại',
    shortLabel: 'Hiện đại',
    description: 'Thiết kế thời trang đương đại dùng để phối giao thoa linh hoạt, không mang nguồn gốc cổ phục.',
  },
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  {
    label: string;
    detail: string;
  }
> = {
  verified_sources: {
    label: 'Có nguồn tham khảo đối chiếu',
    detail: 'Nội dung được tổng hợp từ tư liệu bảo tàng, cơ quan quản lý di sản hoặc nguồn chính thống có dẫn link trực tiếp.',
  },
  partial_sources: {
    label: 'Có nguồn đối chiếu một phần · Cần tham khảo thêm chuyên khảo',
    detail: 'Một số đặc điểm nhận diện đã đối chiếu tư liệu bảo tàng/chính thống; các chi tiết phục dựng sâu hơn vẫn cần tham chiếu thêm chuyên khảo lịch sử.',
  },
  unverified_needs_review: {
    label: 'Chưa đủ nguồn xác minh',
    detail: 'Chưa tìm đủ tư liệu học thuật trực tiếp để khẳng định chắc chắn các chi tiết lịch sử sâu hơn.',
  },
  modern_design_no_heritage_claim: {
    label: 'Thiết kế hiện đại · Không gán yếu tố cổ phục',
    detail: 'Đây là món đồ thời trang đương đại; cẩm nang chỉ mô tả thiết kế, công năng và cách phối hài hòa cùng Việt phục.',
  },
};

/**
 * Complete verified handbook entries for ALL 48 catalog items (male & female).
 */
export const HANDBOOK_ENTRIES: Record<string, HandbookEntry> = {
  // =========================================================================
  // I. ÁO CHÍNH (19 ITEMS)
  // =========================================================================

  garment_aodai_01: {
    itemId: 'garment_aodai_01',
    itemName: 'Áo Dài Truyền Thống Nữ',
    category: 'garment',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo dài truyền thống nữ là một trong những trang phục tiêu biểu của Việt Nam, nổi bật với cổ đứng, thân ôm gọn, tà dài qua gối xẻ hai bên hông và mặc cùng quần dài ống suông [1].',
    originAndHistory:
      'Theo tư liệu Bảo tàng Phụ nữ Nam Bộ dẫn sách Phủ biên tạp lục của Lê Quý Đôn, tiền thân trực tiếp của áo dài hình thành từ cuộc cải cách trang phục dưới thời chúa Nguyễn Phúc Khoát (thế kỷ XVIII) ở Đàng Trong với kiểu áo cổ đứng, không hở lườn [1][2]. Sang thế kỷ XX (mốc năm 1932), các họa sĩ Cát Tường (áo dài Le Mur) và Lê Phổ đã cách tân phom áo theo hướng kết hợp nét mềm mại truyền thống với kỹ thuật cắt may phương Tây, đặt nền móng cho dáng áo dài thanh thoát ngày nay [1].',
    culturalSignificance:
      'Áo dài gắn bó mật thiết với thẩm mỹ kín đáo, uyển chuyển và đời sống văn hóa cộng đồng qua nhiều thế hệ [1]. Năm 2024, Bộ Văn hóa, Thể thao và Du lịch đã ban hành Quyết định số 2320/QĐ-BVHTTDL ghi danh "Tri thức may, mặc áo dài Huế" vào Danh mục Di sản văn hóa phi vật thể quốc gia [3].',
    identifyingFeatures: [
      'Cổ đứng gọn gàng, tay dài mềm mại, phần thân chiết nhẹ tạo độ uyển chuyển [1].',
      'Hai tà trước và sau dài qua gối, xẻ cao ở hai bên hông giúp bước đi linh hoạt và để lộ lớp quần ống suông bên trong.',
      'Thường may từ lụa tơ tằm hoặc vải mềm có độ rủ cao để giữ nhịp bay tự nhiên của tà áo.',
    ],
    usageContext: {
      traditional:
        'Phổ biến từ thế kỷ XX trong sinh hoạt thường nhật tại Huế và các đô thị, đồng thời là lễ phục trang trọng dịp Tết, cưới hỏi, trường học và nghi lễ gia đình [1][3].',
      contemporary:
        'Phù hợp cho lễ Tết, du xuân, chụp ảnh kỷ niệm, đi lễ đền chùa (với chất liệu kín đáo, không quá mỏng) và các sự kiện văn hóa – giáo dục.',
    },
    stylingSuggestions: [
      'Phối chuẩn mực cùng Quần Lụa Trắng Dáng Suông hoặc Quần Lụa Đen và Guốc Mộc để tôn trọn độ bay của tà áo.',
      'Khi du xuân dạo phố có thể kết hợp Quần Jeans Ống Suông và Sneaker Trắng để di chuyển thoải mái; tránh phối cùng Quần Parachute vải dù siêu rộng làm gãy đường rủ tà áo.',
      'Khi đi lễ đền chùa nên cài cổ áo chỉnh tề, tránh chân váy ngắn trên gối và tháo kính râm khi vào nội điện.',
    ],
    didYouKnow:
      'Danh hiệu Di sản văn hóa phi vật thể quốc gia năm 2024 được trao riêng cho "Tri thức may, mặc áo dài Huế" ở cấp quốc gia Việt Nam (không phải danh hiệu UNESCO cho áo dài nói chung) [3].',
    verifiedFactSummary:
      'Áo dài truyền thống phát triển từ áo ngũ thân thời chúa Nguyễn Phúc Khoát (thế kỷ XVIII) và được cách tân mạnh vào thập niên 1930; "Tri thức may, mặc áo dài Huế" là Di sản văn hóa phi vật thể quốc gia (2024).',
    sources: buildRefs('btpn_aodai', 'btpn_nguthan', 'bcp_aodai_hue'),
  },

  garment_nguthan_01: {
    itemId: 'garment_nguthan_01',
    itemName: 'Áo Ngũ Thân Tay Chẽn Nữ',
    category: 'garment',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo ngũ thân tay chẽn nữ là dáng áo dài cổ truyền gồm 5 thân vải ghép nối, cổ đứng lập lĩnh, ống tay ôm gọn (tay chẽn) và hàng 5 khuy cài lệch sang bên phải [1].',
    originAndHistory:
      'Theo tư liệu Bảo tàng Phụ nữ Nam Bộ và Bảo tàng Lịch sử Quốc gia, áo ngũ thân được định hình gắn với chỉ dụ cải cách trang phục năm 1744 dưới thời Võ Vương Nguyễn Phúc Khoát ở Đàng Trong nhằm tạo bản sắc thống nhất, sau đó phổ biến rộng khắp trong triều Nguyễn [1][2]. Đây là một trong hai dạng phổ biến bên cạnh áo ngũ thân tay rộng (áo tấc) [1].',
    culturalSignificance:
      'Áo ngũ thân tay chẽn được xem là tiền thân trực tiếp của áo dài hiện đại và là trang phục thể hiện sự đoan chính, kín đáo của người Việt xưa [1][3]. Trong tư liệu Bảo tàng Phụ nữ Nam Bộ, người xưa chịu ảnh hưởng Nho học thường liên hệ 4 thân ngoài với "tứ thân phụ mẫu", thân thứ 5 ẩn bên trong với người mặc và 5 khuy với 5 đức tính Nhân – Lễ – Nghĩa – Trí – Tín [1].',
    identifyingFeatures: [
      'Cấu trúc 5 thân: 2 thân trước, 2 thân sau khâu dọc sống áo và 1 thân con ẩn dưới vạt trước bên phải [1].',
      'Cổ đứng lập lĩnh (ở áo nữ cổ thường thấp hơn áo nam, khoảng 2 cm theo tư liệu bảo tàng) [1].',
      'Ống tay hẹp (tay chẽn) ôm gọn cổ tay giúp thuận tiện cho sinh hoạt thường ngày [1].',
      'Thân áo suông chữ A kín đáo, không chiết eo bó sát, cài hàng 5 khuy lệch về sườn phải.',
    ],
    usageContext: {
      traditional:
        'Được sử dụng rộng rãi như thường phục trang nhã trong sinh hoạt, giao tế và các dịp lễ Tết của phụ nữ thời Nguyễn [1][3].',
      contemporary:
        'Rất phù hợp để đi lễ đền chùa đầu năm, dự sự kiện văn hóa, chúc Tết gia đình hoặc phối dạo phố thanh lịch.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Lụa Trắng hoặc Quần Lụa Đen dáng suông, Guốc Mộc và Khăn Vấn Nhung cho dịp lễ nghi, chụp ảnh Tết.',
      'Có thể ứng dụng dạo phố cùng Quần Tây May Đo hoặc Sneaker Trắng tối giản mà vẫn giữ phom áo thẳng đứng, cài đủ khuy ngay ngắn.',
      'Tránh phối cùng chân váy ngắn trên gối làm phá vỡ tỷ lệ kín đáo của tà áo ngũ thân.',
    ],
    didYouKnow:
      'Ngày nay, các nghệ nhân và nhà nghiên cứu đã trao tặng nhiều bộ áo dài ngũ thân tay chẽn truyền thống vào sưu tập lưu giữ và trưng bày của Bảo tàng Lịch sử Quốc gia [2].',
    scholarlyNotes:
      'Về cấu trúc 5 thân: bên cạnh cách diễn giải biểu tượng theo Nho học (tứ thân phụ mẫu và Ngũ thường) được ghi nhận rộng rãi [1], nhiều nhà nghiên cứu trang phục cũng nhấn mạnh nguyên nhân kỹ thuật thực tiễn là khổ vải dệt thủ công xưa hẹp nên cần ghép nối nhiều khổ để đủ rộng thân áo.',
    verifiedFactSummary:
      'Áo ngũ thân gắn với cuộc cải cách trang phục năm 1744 dưới thời chúa Nguyễn Phúc Khoát; gồm 5 thân vải, cổ đứng lập lĩnh, ống tay chẽn gọn gàng và cài 5 khuy bên phải.',
    sources: buildRefs('btpn_nguthan', 'btls_tiepnhan_nguthan', 'bcp_aodai_hue'),
  },

  garment_nguthan_nam_01: {
    itemId: 'garment_nguthan_nam_01',
    itemName: 'Áo Ngũ Thân Nam Tay Chẽn',
    category: 'garment',
    gender: 'nam',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo ngũ thân nam tay chẽn là kiểu áo truyền thống dáng suông đĩnh đạc dành cho nam giới, có cổ đứng cao hơn bản nữ, tay áo ôm gọn và vạt đè cài 5 khuy sang bên phải [1].',
    originAndHistory:
      'Hình thành từ cuộc cải cách trang phục năm 1744 của Võ Vương Nguyễn Phúc Khoát ở Đàng Trong và trở thành trang phục phổ biến của nam giới Việt Nam qua các thời kỳ triều Nguyễn [1][2]. Tại Bảo tàng Lịch sử Quốc gia, hiện vật áo dài ngũ thân nam tay chẽn cũng đã được tiếp nhận phục vụ trưng bày và quảng bá di sản [2].',
    culturalSignificance:
      'Tạo nên phong thái khoan thai, chừng mực của sĩ phu và nam giới Việt Nam xưa [1]. Tư liệu Bảo tàng Phụ nữ Nam Bộ ghi nhận quan niệm văn hóa gắn 5 thân áo và 5 chiếc khuy với đạo lý làm người theo Nho học (Nhân – Lễ – Nghĩa – Trí – Tín), bên cạnh thực tế kỹ thuật ghép khổ vải dệt truyền thống [1].',
    identifyingFeatures: [
      'Cổ đứng lập lĩnh (ở bản nam cổ thường cao hơn bản nữ, khoảng 4 cm theo tư liệu Bảo tàng Phụ nữ Nam Bộ) [1].',
      'Thân áo 5 mảnh buông suông thẳng, đường sống lưng và sống trước cân đối, cài 5 khuy dọc sườn phải.',
      'Ống tay chẽn thuôn gọn, dễ cử động khi di chuyển, làm việc hoặc giao tế.',
    ],
    usageContext: {
      traditional:
        'Là thường phục lịch sự và trang phục sinh hoạt xã giao phổ biến của nam giới thời Nguyễn, thường mặc cùng quần dài hai ống và khăn xếp/khăn đóng [1][3].',
      contemporary:
        'Phù hợp cho lễ Tết, dâng hương đền chùa, cưới hỏi truyền thống, tọa đàm văn hóa hoặc dạo phố giao thoa cùng giày da tối giản.',
    },
    stylingSuggestions: [
      'Phối chuẩn mực cùng Quần Lụa Trắng hoặc Quần Lụa Đen dáng suông, Giày Loafer Da Đen và Khăn Vấn Nhung.',
      'Khi du xuân hiện đại có thể kết hợp Quần Tây May Đo và Chelsea Boots hoặc Sneaker Trắng gọn gàng.',
      'Giữ hàng 5 khuy cài chỉnh tề khi tham dự nghi lễ hoặc vào không gian đền chùa.',
    ],
    didYouKnow:
      'Chiếc áo dài ngũ thân nam tay chẽn do cộng đồng yêu cổ phục trao tặng Bảo tàng Lịch sử Quốc gia năm 2021 từng được trưng bày tại triển lãm "Trang phục truyền thống các nước ASEAN" [2].',
    scholarlyNotes:
      'Tương tự bản nữ, ý nghĩa biểu trưng của 5 thân và 5 khuy là cách giải thích văn hóa – đạo lý phổ biến trong truyền thống Nho học [1], song song với lý do thực tế về khổ vải dệt tay thời xưa.',
    verifiedFactSummary:
      'Áo ngũ thân nam tay chẽn định hình từ cải cách trang phục năm 1744 của chúa Nguyễn Phúc Khoát, nổi bật với cổ đứng cao, phom suông thẳng 5 thân và ống tay ôm gọn.',
    sources: buildRefs('btpn_nguthan', 'btls_tiepnhan_nguthan', 'bcp_aodai_hue'),
  },

  garment_nguthan_rong_nam_01: {
    itemId: 'garment_nguthan_rong_nam_01',
    itemName: 'Áo Ngũ Thân Tay Rộng Gấm Vàng',
    category: 'garment',
    gender: 'nam',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo ngũ thân tay rộng (thường gọi là Áo Tấc, áo lễ hay áo thụng) là biến thể lễ nghi trang trọng của dòng áo ngũ thân với ống tay rộng dài buông rủ [1][2].',
    originAndHistory:
      'Cùng nguồn gốc với áo ngũ thân tay chẽn từ cuộc cải cách trang phục Đàng Trong của chúa Nguyễn Phúc Khoát (1714–1765) và phát triển suốt triều Nguyễn [1][3]. Sưu tập y phục thời Nguyễn tại Bảo tàng Lịch sử Quốc gia lưu giữ nhiều hiện vật áo lễ, bổ phục may theo kiểu áo tấc [2].',
    culturalSignificance:
      'Áo Tấc dùng chung cho cả nam và nữ trong các nghi thức trọng thể, lễ tế, cưới hỏi và hội lễ, mang lại dáng vẻ ung dung, trang nghiêm [1][3]. Trong đời sống đương đại, áo Tấc là một trong những biểu tượng tiêu biểu của phong trào phục dựng Việt phục [1].',
    identifyingFeatures: [
      'Giữ nguyên cấu trúc 5 thân, cổ đứng lập lĩnh và cài 5 khuy lệch bên phải như áo ngũ thân [3].',
      'Ống tay mở rộng, dài và có độ rủ lớn, tạo nếp vải trang trọng khi chắp tay hoặc bước đi [1].',
      'Mẫu trong studio sử dụng sắc gấm vàng dệt họa tiết mây cổ mang tính thẩm mỹ lễ hội.',
    ],
    usageContext: {
      traditional:
        'Mặc trong đại lễ, tế lễ gia tiên, cưới hỏi và nghi thức trang trọng thời Nguyễn (lưu ý thời quân chủ sắc vàng chính hoàng thuộc quy chế riêng của hoàng gia, không phổ dụng cho thường dân) [1][2][4].',
      contemporary:
        'Rất phù hợp chụp ảnh Tết, lễ gia tiên, lễ hội văn hóa và đi lễ đền chùa đầu năm.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Lụa Trắng hoặc Quần Lụa Đen dáng suông, Giày Loafer Da Đen hoặc Chelsea Boots và Khăn Vấn Nhung.',
      'Có thể cầm thêm Quạt Xếp Nan Tre khi chụp ảnh di tích; tránh phối quần cargo hoặc phụ kiện quá hầm hố làm mất vẻ trang nghiêm của ống tay rộng.',
    ],
    didYouKnow:
      'Trong thời Nguyễn, màu vàng (chính hoàng) được triều đình kiểm soát chặt chẽ cho vua và hoàng gia; thậm chí từ đời vua Thiệu Trị, triều đình đã đặt riêng các hộ dệt ở Hà Đông dệt gấm lụa vàng phục vụ hoàng thất [4]. Ngày nay sắc gấm vàng được tự do ứng dụng trong trang phục lễ Tết.',
    verifiedFactSummary:
      'Áo ngũ thân tay rộng (Áo Tấc) là dáng áo lễ nghi trang trọng từ thời chúa Nguyễn Phúc Khoát và triều Nguyễn, hiện diện trong sưu tập y phục thời Nguyễn tại Bảo tàng Lịch sử Quốc gia.',
    sources: buildRefs('vnanet_aotac', 'btls_yphuc_nguyen', 'btpn_nguthan', 'btls_trangphuc_cungdinh'),
  },

  garment_giaolinh_nam_01: {
    itemId: 'garment_giaolinh_nam_01',
    itemName: 'Áo Giao Lĩnh Nam Xanh Rêu',
    category: 'garment',
    gender: 'nam',
    classification: 'traditional',
    verificationStatus: 'partial_sources',
    verificationNote:
      'Sự tồn tại của cổ giao lĩnh được ghi nhận trong sưu tập hiện vật thời Nguyễn tại Bảo tàng Lịch sử Quốc gia; các chi tiết cắt may phục dựng thời Lý – Trần – Lê cần đối chiếu thêm chuyên khảo chuyên ngành.',
    shortIntro:
      'Áo giao lĩnh nam là kiểu áo cổ chéo truyền thống với hai vạt đan nhau trước ngực tạo cổ chữ V, tay áo rộng và thắt đai lưng ngang eo [1][2].',
    originAndHistory:
      'Giao lĩnh (cổ giao nhau) là một trong những cấu trúc cổ áo lâu đời trong truyền thống y phục Việt Nam trước khi áo lập lĩnh (cổ đứng) phổ biến rộng rãi [2]. Trong sưu tập hiện vật thời Nguyễn tại Bảo tàng Lịch sử Quốc gia vẫn ghi nhận hiện vật áo lễ, bổ phục có "cổ giao lĩnh" [1].',
    culturalSignificance:
      'Kiểu dáng khoan thai, rộng rãi của áo giao lĩnh gợi nhớ phong thái nho nhã của người xưa và đang được cộng đồng nghiên cứu, giới trẻ phục dựng trong các không gian di sản và lễ hội văn hóa [2].',
    identifyingFeatures: [
      'Hai vạt cổ bắt chéo trước ngực (theo quy cách truyền thống vạt trái đè lên vạt phải — "hữu nhậm"), tạo thành đường cổ chữ V rõ nét.',
      'Ống tay rộng buông rủ cùng lớp lót cổ và lót tay tương phản màu kem ngà.',
      'Thân áo dài, giữ cố định bằng dải đai thắt ngang eo.',
    ],
    usageContext: {
      traditional:
        'Xuất hiện qua nhiều giai đoạn lịch sử Việt Nam ở cả dạng thường phục lẫn lễ phục tùy chất liệu và quy chế từng thời kỳ [1][2].',
      contemporary:
        'Thích hợp mặc khi tham quan di tích cổ, đi lễ đền chùa, chụp ảnh Tết và tham gia các sự kiện trải nghiệm văn hóa.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Lụa Đen hoặc Quần Lụa Trắng dáng suông và Giày Loafer Da Đen hoặc Chelsea Boots.',
      'Có thể kết hợp Quạt Xếp Nan Tre hoặc Khăn Vấn Nhung; giữ vạt cổ chéo phẳng phiu và đai lưng thắt gọn gàng.',
    ],
    scholarlyNotes:
      'Mẫu áo trong ứng dụng thể hiện phom cổ chéo – tay rộng phục dựng phổ biến hiện nay. Với các chi tiết khảo cổ học chuyên sâu theo từng triều đại (Lý, Trần, Hậu Lê), người học nên tham chiếu thêm chuyên khảo in và hiện vật tượng/phù điêu gốc.',
    verifiedFactSummary:
      'Áo giao lĩnh nhận diện qua cấu trúc cổ chéo (vạt trái đè vạt phải), tay rộng và thắt đai eo; kiểu cổ giao lĩnh vẫn hiện diện trên hiện vật áo lễ thời Nguyễn tại Bảo tàng Lịch sử Quốc gia.',
    sources: buildRefs('btls_yphuc_nguyen', 'nd_hoisinh_cophuc'),
  },

  garment_giaolinh_nu_01: {
    itemId: 'garment_giaolinh_nu_01',
    itemName: 'Áo Giao Lĩnh Cổ Chéo',
    category: 'garment',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'partial_sources',
    verificationNote:
      'Cấu trúc cổ giao lĩnh được ghi nhận trên hiện vật Bảo tàng Lịch sử Quốc gia; chi tiết tỷ lệ phục dựng áo nữ thời Lý – Trần – Lê cần đối chiếu thêm chuyên khảo lịch sử trang phục.',
    shortIntro:
      'Áo giao lĩnh cổ chéo nữ có hai vạt trước vắt chéo thành cổ chữ V đoan trang, ống tay thụng rộng và thắt đai lụa ngang eo [1][2].',
    originAndHistory:
      'Kiểu cổ giao lĩnh là hình thức trang phục truyền thống lâu đời trong lịch sử Việt Nam, từng hiện diện trước và song hành cùng các dáng áo về sau; sưu tập Bảo tàng Lịch sử Quốc gia cũng lưu giữ hiện vật áo lễ có cấu trúc cổ giao lĩnh thời Nguyễn [1]. Hiện nay dáng áo này được giới trẻ quan tâm phục dựng trong phong trào tìm về di sản [2].',
    culturalSignificance:
      'Phom áo rộng rãi, đường cổ chéo trang nhã và độ rủ của ống tay rộng thể hiện nét đẹp điềm đạm, kín đáo trong thẩm mỹ truyền thống Á Đông [2].',
    identifyingFeatures: [
      'Hai vạt trước bắt chéo trước ngực (vạt trái đè lên vạt phải) tạo thành cổ chữ V kín đáo.',
      'Tay áo thụng rộng buông mềm, tạo độ uyển chuyển khi cử động.',
      'Dải đai lụa thắt ngang eo giúp định hình tỷ lệ cân đối.',
    ],
    usageContext: {
      traditional:
        'Được sử dụng trong đời sống và nghi lễ truyền thống xưa với chất liệu, màu sắc thay đổi tùy tầng lớp và thời kỳ [1][2].',
      contemporary:
        'Phù hợp tham quan di tích, lễ đền chùa đầu năm, chụp ảnh nghệ thuật Tết và lễ hội di sản.',
    },
    stylingSuggestions: [
      'Phối hài hòa cùng Quần Lụa Trắng hoặc Quần Lụa Đen dáng suông, Guốc Mộc và Quạt Xếp Nan Tre.',
      'Tránh ghép cùng chân váy ngắn hoặc quần quá phồng làm mất nét thanh thoát của tà áo dài.',
    ],
    scholarlyNotes:
      'Do nguồn trực tuyến công khai từ bảo tàng chưa đăng tải đầy đủ bản vẽ cắt may chi tiết áo giao lĩnh nữ thời Lý – Trần – Lê, các yếu tố tỷ lệ và màu sắc trên mẫu minh họa mang tính tái hiện tham khảo phục vụ giáo dục và phối đồ.',
    verifiedFactSummary:
      'Áo giao lĩnh cổ chéo nhận diện qua hai vạt bắt chéo (vạt trái đè vạt phải), ống tay thụng rộng và đai lụa thắt eo.',
    sources: buildRefs('btls_yphuc_nguyen', 'nd_hoisinh_cophuc'),
  },

  garment_vienlinh_nam_01: {
    itemId: 'garment_vienlinh_nam_01',
    itemName: 'Áo Viên Lĩnh Nam Đỏ Rượu',
    category: 'garment',
    gender: 'nam',
    classification: 'traditional',
    verificationStatus: 'partial_sources',
    verificationNote:
      'Sưu tập Bảo tàng Lịch sử Quốc gia ghi nhận hiện vật áo bào triều Nguyễn có cổ bàn lĩnh (cổ tròn); các chi tiết phục dựng áo viên lĩnh thời Lý – Trần – Lê cần đối chiếu thêm chuyên khảo in.',
    shortIntro:
      'Áo viên lĩnh nam là kiểu áo cổ tròn ôm sát chân cổ, thân dài rộng, tay rộng và thắt đai lưng tạo phong thái nghiêm trang [1][2].',
    originAndHistory:
      'Viên lĩnh (cổ tròn, trong nhiều tư liệu thời Nguyễn gọi là cổ bàn lĩnh) là dáng áo phổ biến trong hệ thống triều phục và lễ phục quân chủ Việt Nam [1]. Bảo tàng Lịch sử Quốc gia hiện lưu giữ nhiều hiện vật áo mãng bào, áo thường triều thời Nguyễn mang cấu trúc cổ tròn (cổ bàn lĩnh) cùng kỹ thuật dệt thêu công phu [1].',
    culturalSignificance:
      'Dáng cổ tròn khép kín kết hợp tay rộng và đai lưng tạo cảm giác tôn nghiêm, đoan chính, thường gắn với không gian lễ nghi và phẩm phục trong lịch sử [1][2].',
    identifyingFeatures: [
      'Cổ áo cắt tròn ôm gọn quanh chân cổ, khép kín trang trọng [1].',
      'Thân áo dài rộng, tay áo thụng có độ rủ lớn.',
      'Điểm nhấn đai lưng tối màu kèm khóa kim loại giúp định hình dáng đứng đĩnh đạc.',
    ],
    usageContext: {
      traditional:
        'Trong lịch sử quân chủ, các dạng áo cổ tròn thường gắn với triều phục, lễ phục của vua quan theo quy chế phẩm cấp nghiêm ngặt về màu sắc và hoa văn [1][3].',
      contemporary:
        'Phù hợp cho lễ hội văn hóa, chụp ảnh di sản tại di tích cổ, đi lễ đền chùa hoặc sự kiện tái hiện lịch sử.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Lụa Đen hoặc Quần Tây May Đo và Giày Loafer Da Đen hoặc Chelsea Boots.',
      'Có thể kết hợp Khăn Vấn Nhung hoặc Quạt Xếp Nan Tre; tránh phối phụ kiện streetwear quá phá cách nếu hướng tới vẻ trang nghiêm.',
    ],
    scholarlyNotes:
      'Tên gọi "viên lĩnh" và "bàn lĩnh" thường cùng chỉ cấu trúc cổ tròn trong khảo cứu trang phục cổ Việt Nam. Tỷ lệ và màu đỏ rượu trên mẫu trong studio là bản thể hiện mang tính thẩm mỹ lễ hội đương đại; các quy chế màu sắc – hoa văn triều phục từng thời kỳ cần đối chiếu thêm sử liệu gốc.',
    verifiedFactSummary:
      'Áo viên lĩnh (cổ tròn / bàn lĩnh) là dáng áo cổ tròn ôm chân cổ, thân dài rộng gắn với hệ thống lễ phục – triều phục xưa, hiện diện trong sưu tập y phục tại Bảo tàng Lịch sử Quốc gia.',
    sources: buildRefs('btls_yphuc_nguyen', 'nd_hoisinh_cophuc', 'btls_trangphuc_cungdinh'),
  },

  garment_nhatbinh_01: {
    itemId: 'garment_nhatbinh_01',
    itemName: 'Áo Nhật Bình Cung Đình',
    category: 'garment',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo Nhật Bình là dáng áo đối khâm cung đình triều Nguyễn dành cho nữ giới hoàng tộc và mệnh phụ cao cấp, nổi bật với cổ áo bản rộng ghép thành hình chữ nhật trước ngực [1][2].',
    originAndHistory:
      'Dưới triều Nguyễn (thế kỷ XIX), hệ thống trang phục cung đình được quy định chặt chẽ theo phẩm cấp trong các bộ điển lệ như Khâm định Đại Nam hội điển sự lệ [3][4]. Các cổ vật gốc hiện còn lưu giữ và được hồi hương — như chiếc áo Nhật Bình lụa thêu thế kỷ XIX hiến tặng cho Thừa Thiên Huế năm 2022 hay hiện vật áo Nhật Bình lễ phục triều đình ban tặng Nhất phẩm phu nhân thời Nguyễn — minh chứng cho vị thế trang trọng của dòng áo này [1][2].',
    culturalSignificance:
      'Áo Nhật Bình phản ánh trình độ đỉnh cao của nghệ thuật dệt gấm, thêu kim tuyến và mỹ học cung đình Huế thời Nguyễn [1][3]. Màu sắc, chất liệu (sa, gấm, đoạn) và đồ án hoa văn (phượng, loan, hoa lá, chữ Thọ...) phân định rõ thứ bậc của Hoàng thái hậu, Hoàng hậu, Phi tần, Công chúa và mệnh phụ [2][4].',
    identifyingFeatures: [
      'Cổ áo bản rộng, khi khép hai vạt đối khâm trước ngực tạo thành khung hình chữ nhật cân đối.',
      'Thân áo xẻ giữa (đối khâm), tà dài rộng qua gối và ống tay thụng rộng.',
      'Viền tay có dải màu nhiều sắc nổi bật; thân áo thường trang trí họa tiết chim phượng/loan, hoa lá và mây sóng thêu công phu [4].',
    ],
    motifsAndSymbols:
      'Theo Bảo tàng Lịch sử Quốc gia dẫn Khâm định Đại Nam hội điển sự lệ, chim phượng là biểu tượng gắn với Hoàng hậu và bậc nữ giới tôn quý trong hoàng cung, được quy định nghiêm ngặt về số lượng và kiểu thức theo thứ bậc [4]. Riêng cách giải thích dải màu ở cửa tay tượng trưng "Ngũ Hành tương sinh" là quan niệm văn hóa phổ biến trong cộng đồng hiện nay và cần đối chiếu thêm nguyên văn điển chế triều Nguyễn.',
    usageContext: {
      traditional:
        'Là lễ phục / thường phục cung đình của Hoàng thái hậu, Hoàng hậu, Phi tần, Công chúa và các bậc mệnh phụ được triều đình ban tặng dưới triều Nguyễn [1][2].',
      contemporary:
        'Thường được lựa chọn trong lễ ăn hỏi, lễ gia tiên, chụp ảnh Tết di sản, lễ hội áo dài – cổ phục và các không gian di tích cố đô.',
    },
    stylingSuggestions: [
      'Phối chuẩn mực cùng Quần Lụa Trắng Dáng Suông, Guốc Mộc hoặc Guốc Sơn Mài và Khăn Vấn Nhung gọn gàng.',
      'Không phối Áo Nhật Bình cung đình Huế với Nón Quai Thao dân gian Kinh Bắc để tránh lệch chuẩn văn hóa vùng miền và lễ nghi.',
      'Nên mặc áo lót kín đáo màu sáng bên trong thay vì áo croptop hở bụng để giữ đúng vẻ trang trọng của phom đối khâm.',
    ],
    didYouKnow:
      'Năm 2022, một cổ vật áo Nhật Bình lụa thêu thế kỷ XIX cùng mũ quan triều Nguyễn đã được đấu giá thành công tại Tây Ban Nha và hiến tặng lại cho Thừa Thiên Huế để bảo quản, trưng bày phục vụ công chúng [1].',
    scholarlyNotes:
      'Một số tài liệu phổ thông ghi chung mốc năm 1807 (Gia Long năm thứ 6) cho toàn bộ quy chế áo Nhật Bình và khẳng định tuyệt đối ý nghĩa "Ngũ Hành tương sinh" của dải tay áo. Trong phạm vi tư liệu bảo tàng và cơ quan quản lý di sản tiếp cận trực tiếp ở đây, ứng dụng chỉ khẳng định chắc chắn niên đại thế kỷ XIX dưới triều Nguyễn và hệ thống phân cấp hoa văn – màu sắc cung đình; các chi tiết niên biểu cụ thể từng đời vua cần đối chiếu thêm nguyên bản Khâm định Đại Nam hội điển sự lệ.',
    verifiedFactSummary:
      'Áo Nhật Bình là trang phục đối khâm cung đình triều Nguyễn (thế kỷ XIX) dành cho hậu phi, công chúa và mệnh phụ cao cấp, nhận diện qua cổ bản rộng hình chữ nhật và hoa văn thêu tinh xảo.',
    sources: buildRefs('bvhttdl_nhatbinh', 'vnanet_phucdung_nguyen', 'btls_trangphuc_cungdinh', 'btls_long_phung'),
  },

  garment_tuthan_01: {
    itemId: 'garment_tuthan_01',
    itemName: 'Áo Tứ Thân Kinh Bắc',
    category: 'garment',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo tứ thân là trang phục dân gian truyền thống lâu đời của phụ nữ vùng đồng bằng Bắc Bộ, gồm 4 vạt vải mặc ngoài áo yếm, gắn bó sâu sắc với không gian văn hóa Quan họ Kinh Bắc [1][2].',
    originAndHistory:
      'Áo tứ thân phổ biến rộng rãi trong đời sống nông thôn và hội làng vùng đồng bằng Bắc Bộ trước khi áo ngũ thân và áo dài hiện đại dần thay thế vào thế kỷ XX [2][3]. Trong văn hóa Quan họ Bắc Ninh (49 làng Quan họ vùng Kinh Bắc), bộ áo tứ thân (còn có lối mặc mớ ba mớ bảy) kết hợp yếm đào và nón quai thao là hình ảnh biểu tượng của các liền chị [1][2].',
    culturalSignificance:
      'Trang phục phản ánh lối sống cần cù, nét duyên kín đáo và thẩm mỹ hài hòa màu sắc của phụ nữ Bắc Bộ xưa [2]. Lưu ý: Dân ca Quan họ Bắc Ninh được UNESCO ghi danh là Di sản văn hóa phi vật thể đại diện của nhân loại năm 2009 [4]; bản thân chiếc áo tứ thân không phải di sản UNESCO độc lập nhưng là một thành tố thị giác gắn liền với không gian thực hành Quan họ [1][4].',
    identifyingFeatures: [
      'Cấu trúc 4 thân vải dài: hai thân sau ghép liền ở sống lưng, hai thân trước để rời có thể buông tự nhiên hoặc buộc gọn trước bụng [2].',
      'Mặc phối nhiều lớp với áo yếm bên trong và dải thắt lưng lụa ngang eo.',
      'Chất liệu truyền thống thường mộc mạc (vải thô, đũi, tơ tằm) với tông màu trầm ấm như nâu, cánh gián, đen.',
    ],
    usageContext: {
      traditional:
        'Trang phục thường nhật và lễ hội truyền thống của phụ nữ vùng đồng bằng Bắc Bộ; đặc biệt trang trọng khi mặc nhiều lớp (mớ ba mớ bảy) trong hội xuân Quan họ [2][3].',
      contemporary:
        'Phù hợp cho lễ hội xuân, chụp ảnh Tết mang phong vị Bắc Bộ, biểu diễn nghệ thuật dân gian và các sự kiện văn hóa.',
    },
    stylingSuggestions: [
      'Phối kinh điển cùng Quần Lụa Đen Đoan Trang, Guốc Mộc Quai Nhung Đỏ, Nón Quai Thao Kinh Bắc và Quạt Xếp Nan Tre.',
      'Có thể biến tấu nhẹ nhàng với Chân Váy Xếp Ly Dáng Dài khi chụp ảnh lễ hội ngoài trời.',
    ],
    didYouKnow:
      'Dân ca Quan họ Bắc Ninh — không gian văn hóa gắn liền với bộ áo tứ thân và nón quai thao của liền chị — chính thức được UNESCO ghi danh là Di sản văn hóa phi vật thể đại diện của nhân loại vào năm 2009 [1][4].',
    scholarlyNotes:
      'Áo tứ thân là trang phục chung của phụ nữ nhiều vùng đồng bằng Bắc Bộ, không chỉ riêng Kinh Bắc. Cách giải thích "4 vạt áo tượng trưng tứ thân phụ mẫu" là một diễn giải văn hóa dân gian phổ biến, tồn tại song song với nguyên nhân thực tiễn về khổ vải dệt thủ công xưa.',
    verifiedFactSummary:
      'Áo tứ thân gồm 4 vạt vải mặc ngoài áo yếm, là trang phục dân gian tiêu biểu của phụ nữ đồng bằng Bắc Bộ và gắn liền với không gian thực hành Dân ca Quan họ Bắc Ninh (UNESCO 2009).',
    sources: buildRefs('btls_quanho', 'pvn_non_quaithao', 'btpn_nguthan', 'unesco_quanho'),
  },

  garment_baba_01: {
    itemId: 'garment_baba_01',
    itemName: 'Áo Bà Ba Nam Bộ',
    category: 'garment',
    gender: 'unisex',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo bà ba là trang phục truyền thống giản dị, thoáng nhẹ gắn bó mật thiết với đời sống lao động, văn hóa sông nước và lịch sử của người dân Nam Bộ [1].',
    originAndHistory:
      'Theo tư liệu trưng bày chuyên đề "Chiếc áo bà ba – Đượm tình phương Nam" của Bảo tàng Phụ nữ Nam Bộ (được Bảo tàng Lịch sử Quân sự Việt Nam giới thiệu), chiếc áo bà ba đã trải qua quá trình hình thành và biến đổi gắn liền với lịch sử vùng đất phương Nam qua nhiều thời kỳ, từ chất liệu vải thô mộc phục vụ lao động đến các chất liệu mềm nhẹ, đa dạng sắc màu hơn trong thế kỷ XX [1].',
    culturalSignificance:
      'Áo bà ba tôn vinh vẻ đẹp chân chất, phóng khoáng, cần cù và nghĩa tình của con người Nam Bộ; không chỉ hiện diện trong đời sống miệt vườn, sông nước mà còn gắn với hình ảnh lịch sử của các thế hệ phụ nữ Nam Bộ qua hai cuộc kháng chiến [1].',
    identifyingFeatures: [
      'Thân áo dáng ngắn ngang hông, xẻ tà nhỏ hai bên hông giúp vận động thoải mái.',
      'Thân sau may liền một mảnh, thân trước hai mảnh cài hàng cúc chạy thẳng chính giữa ngực.',
      'Có hai túi đắp tiện dụng phía trước bụng; cổ tròn gọn hoặc biến tấu cổ mềm nhẹ.',
    ],
    usageContext: {
      traditional:
        'Trang phục thường nhật dùng cho cả nam và nữ trong sinh hoạt, lao động nông nghiệp, chợ nổi và đời sống cộng đồng Nam Bộ [1].',
      contemporary:
        'Rất dễ ứng dụng khi du xuân dạo phố, chụp ảnh chợ hoa Tết, sự kiện văn hóa Nam Bộ hoặc phối giao thoa năng động hằng ngày.',
    },
    stylingSuggestions: [
      'Phối chuẩn phong vị Nam Bộ cùng Quần Lụa Đen, Guốc Mộc, Nón Lá và Túi Cói Đan Tay.',
      'Không phối Áo Bà Ba Nam Bộ cùng Nón Quai Thao Kinh Bắc để tránh lệch chuẩn văn hóa vùng miền.',
      'Khi dạo phố trẻ trung có thể kết hợp Quần Jeans Ống Suông và Sneaker Trắng.',
    ],
    scholarlyNotes:
      'Về nguồn gốc tên gọi "bà ba", giới nghiên cứu hiện tồn tại nhiều giả thuyết khác nhau (như giả thuyết giao lưu văn hóa với cộng đồng Baba/Peranakan vùng Mã Lai hoặc sự bản địa hóa kiểu áo ngắn miền Nam) và chưa có một văn bản lịch sử đơn nhất khẳng định tuyệt đối.',
    verifiedFactSummary:
      'Áo bà ba là trang phục ngắn ngang hông, cài hàng cúc giữa ngực và có hai túi trước, gắn liền với đời sống văn hóa và lịch sử người dân Nam Bộ (trưng bày chuyên đề tại Bảo tàng Phụ nữ Nam Bộ).',
    sources: buildRefs('btlsqs_baba', 'vnanet_guocmoc'),
  },

  garment_aodai_truc_nam_01: {
    itemId: 'garment_aodai_truc_nam_01',
    itemName: 'Áo Dài Nam Cách Tân Thêu Trúc',
    category: 'garment',
    gender: 'nam',
    classification: 'modernized',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Mẫu áo dài nam cách tân dáng gọn ngang gối, kết hợp phom áo dài cổ trụ truyền thống với kỹ thuật thêu cành trúc hiện đại trên nền gấm pha lụa trắng ngà [1][2].',
    originAndHistory:
      'Kế thừa tinh thần phom áo dài nam phát triển từ dòng áo ngũ thân truyền thống [1], nhưng được thiết kế lại theo nhịp sống đương đại với chiều dài gọn gàng, chất liệu nhẹ và bố cục thêu tối giản. Họa tiết cây trúc trên áo bắt nguồn từ bộ Tứ quý (Tùng – Cúc – Trúc – Mai) quen thuộc trong mỹ thuật truyền thống Việt Nam [2].',
    culturalSignificance:
      'Là cầu nối dễ mặc cho nam giới trẻ trong dịp Tết và lễ hội, vừa giữ được đường nét nhận diện của áo dài Việt vừa đảm bảo sự năng động khi di chuyển.',
    identifyingFeatures: [
      'Cổ trụ thấp gọn gàng, phom dáng đứng vừa vặn và chiều dài tà ngang gối.',
      'Nền vải trắng ngà sáng trang nhã, điểm nhấn cành trúc xanh thêu nổi dọc thân áo.',
    ],
    inheritedElements: [
      'Cấu trúc cổ đứng/cổ trụ và đường xẻ tà hai bên hông của dòng áo dài truyền thống [1].',
      'Hình tượng cây trúc trong mỹ thuật Tứ quý truyền thống [2].',
    ],
    modernElements: [
      'Chiều dài tà rút gọn ngang gối, cầu vai may đứng phom theo kỹ thuật cắt may hiện đại.',
      'Cách bố trí họa tiết thêu bất đối xứng tối giản, dễ phối cùng quần tây và giày da đương đại.',
    ],
    motifsAndSymbols:
      'Theo Bảo tàng Lịch sử Quốc gia về bộ tranh Tứ quý (Tùng – Cúc – Trúc – Mai), bốn loài cây tượng trưng cho bốn mùa và những phẩm chất cao đẹp của người quân tử; trong đó cây trúc (thuộc họ tre) gắn với tinh thần ngay thẳng, thanh tao [2].',
    usageContext: {
      traditional:
        'Bản thân mẫu áo là sáng tạo đương đại, không phải cổ phục lịch sử nguyên bản.',
      contemporary:
        'Rất phù hợp chụp ảnh Tết, du xuân, chúc Tết gia đình, lễ đền chùa đầu năm và gặp gỡ bạn bè.',
    },
    stylingSuggestions: [
      'Phối lịch lãm cùng Quần Tây May Đo Cạp Cao hoặc Quần Lụa Đen và Giày Loafer Da Đen.',
      'Có thể phối năng động cùng Quần Jeans Ống Suông và Sneaker Trắng khi du xuân dạo phố.',
    ],
    verifiedFactSummary:
      'Thiết kế áo dài nam cách tân đương đại kết hợp phom cổ trụ – xẻ tà truyền thống với họa tiết cây trúc trong mỹ thuật Tứ quý (Bảo tàng Lịch sử Quốc gia).',
    sources: buildRefs('btpn_nguthan', 'btls_tuquy_truc'),
  },

  garment_corset_satin: {
    itemId: 'garment_corset_satin',
    itemName: 'Áo Yếm Lụa Cách Tân',
    category: 'garment',
    gender: 'nu',
    classification: 'modernized',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo yếm lụa satin cách tân lấy nền tảng từ dáng áo yếm cổ truyền của phụ nữ Việt xưa nhưng được thiết kế để mặc độc lập theo thẩm mỹ thời trang đương đại [1].',
    originAndHistory:
      'Trong lịch sử trang phục dân gian Bắc Bộ, áo yếm (như yếm đào màu đỏ thắm, hồng tươi) vốn là lớp áo lót mặc bên trong áo tứ thân để che ngực, tạo nét duyên kín đáo cho người phụ nữ [1]. Sang thời kỳ đương đại, nhiều nhà thiết kế đã biến tấu áo yếm thành trang phục mặc ngoài bằng lụa satin với phom ôm gọn và vạt cánh sen.',
    culturalSignificance:
      'Cho thấy cách thời trang đương đại đối thoại với chi tiết cổ truyền của phụ nữ Việt, song cần phân biệt rõ công năng xưa (áo lót bên trong) và công năng nay (áo thời trang mặc ngoài) để chọn đúng bối cảnh sử dụng.',
    identifyingFeatures: [
      'Dải quai lụa vắt qua cổ gợi nhớ cấu trúc dây cổ của áo yếm truyền thống.',
      'Thân áo ôm nhẹ vòng eo, vạt trước tạo dáng cánh sen bằng chất liệu satin đỏ son.',
    ],
    inheritedElements: [
      'Kiểu dây quàng cổ và mảng thân trước che ngực đặc trưng của áo yếm truyền thống Bắc Bộ [1].',
      'Sắc đỏ son gợi liên tưởng tới màu yếm đào quen thuộc trong lễ hội dân gian.',
    ],
    modernElements: [
      'Cấu trúc cắt cúp ôm dáng hiện đại (kiểu corset mềm) và vạt cánh sen hoàn thiện để mặc ngoài độc lập.',
      'Chất liệu satin bóng nhẹ tạo hiệu ứng bắt sáng cho chụp ảnh đương đại.',
    ],
    usageContext: {
      traditional:
        'Áo yếm cổ truyền xưa là lớp mặc lót bên trong áo tứ thân, không mặc đơn lẻ nơi lễ nghi trang nghiêm [1].',
      contemporary:
        'Phù hợp cho chụp ảnh nghệ thuật, gặp gỡ bạn bè, dạo phố hoặc tiệc trẻ trung; KHÔNG phù hợp khi đi lễ đền chùa do thiết kế hở vai.',
    },
    stylingSuggestions: [
      'Phối thanh thoát cùng Quần Lụa Draping Ống Rộng hoặc Chân Váy Xếp Ly Dáng Dài khi chụp ảnh Tết hoặc gặp gỡ bạn bè.',
      'Có thể khoác thêm Áo Blazer Cropped bên ngoài nếu muốn tăng độ kín đáo khi di chuyển ngoài phố.',
      'Không sử dụng cho dịp Lễ Đền Chùa Đầu Năm vì vi phạm nguyên tắc kín cổ, kín vai nơi thờ tự.',
    ],
    verifiedFactSummary:
      'Áo yếm lụa cách tân phát triển từ áo yếm cổ truyền (vốn là áo lót mặc trong áo tứ thân Bắc Bộ) thành áo mặc ngoài hiện đại; chỉ phù hợp dạo phố/chụp ảnh, không mặc vào đền chùa.',
    sources: buildRefs('pvn_non_quaithao'),
  },

  garment_thun_dongson_nam_01: {
    itemId: 'garment_thun_dongson_nam_01',
    itemName: 'Áo Thun Họa Tiết Đông Sơn',
    category: 'garment',
    gender: 'nam',
    classification: 'heritage_inspired',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo thun streetwear hiện đại cổ tròn tay ngắn in họa tiết lấy cảm hứng từ mặt trống đồng Đông Sơn sắc đồng cổ [1].',
    originAndHistory:
      'Cần phân biệt rõ hai tầng nguồn gốc: bản thân chiếc áo thun (T-shirt) là trang phục hiện đại phổ biến toàn cầu từ thế kỷ XX; còn họa tiết in trên áo lấy cảm hứng từ hoa văn trống đồng thuộc nền văn hóa Đông Sơn (tiêu biểu là Bảo vật quốc gia Trống đồng Ngọc Lũ đang lưu giữ tại Bảo tàng Lịch sử Quốc gia) [1].',
    motifVsProductNote:
      'Nguồn gốc họa tiết: Văn hóa Đông Sơn (thời đại kim khí Việt cổ, tiêu biểu qua Trống đồng Ngọc Lũ tại Bảo tàng Lịch sử Quốc gia) [1]. Nguồn gốc trang phục: Áo thun cotton hiện đại thế kỷ XX–XXI — KHÔNG phải trang phục của cư dân thời Đông Sơn.',
    culturalSignificance:
      'Việc đưa hoa văn khảo cổ học lên áo thun thường ngày giúp thế hệ trẻ tiếp cận và nhận diện các biểu tượng di sản văn hóa Đông Sơn một cách gần gũi hơn.',
    identifyingFeatures: [
      'Phom áo thun cổ tròn, tay ngắn, dáng suông streetwear bằng vải cotton màu đen than wash.',
      'Điểm nhấn đồ họa ở giữa ngực mô phỏng bố cục mặt trống đồng với tia mặt trời và các vành hoa văn đồng tâm.',
    ],
    motifsAndSymbols:
      'Theo Bảo tàng Lịch sử Quốc gia mô tả Bảo vật quốc gia Trống đồng Ngọc Lũ (loại Heger I), chính giữa mặt trống đúc nổi ngôi sao 14 cánh (hình mặt trời) xen giữa họa tiết lông công, bao quanh bởi 16 vành hoa văn hình học, người hóa trang lông chim nhảy múa, giã gạo chày đôi và hình chim [1].',
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố, gặp gỡ bạn bè, cà phê, du xuân năng động hoặc các sự kiện giao lưu văn hóa trẻ.',
    },
    stylingSuggestions: [
      'Phối gọn gàng cùng Quần Jean Ống Rộng Baggy Vintage, Quần Kaki Cargo hoặc Quần Jeans Ống Suông và Sneaker Trắng.',
      'Có thể khoác ngoài Áo Blazer Nam Xanh Navy khi muốn chuyển sang diện mạo smart-casual.',
    ],
    didYouKnow:
      'Trống đồng Ngọc Lũ được phát hiện tại Hà Nam cuối thế kỷ XIX, được Trường Viễn Đông Bác Cổ sưu tầm năm 1902 và lưu giữ, trưng bày tại Bảo tàng Lịch sử Quốc gia từ năm 1958 đến nay [1].',
    verifiedFactSummary:
      'Đây là áo thun hiện đại (không phải trang phục thời Đông Sơn), sử dụng họa tiết đồ họa lấy cảm hứng từ hoa văn mặt Trống đồng Ngọc Lũ thuộc văn hóa Đông Sơn (Bảo tàng Lịch sử Quốc gia).',
    sources: buildRefs('btls_trongdong_ngoclu'),
  },

  garment_cuban_shirt: {
    itemId: 'garment_cuban_shirt',
    itemName: 'Áo Sơ Mi Cuban Shirt Họa Tiết Retro',
    category: 'garment',
    gender: 'nam',
    classification: 'heritage_inspired',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo sơ mi cổ mở kiểu Cuban hiện đại bằng vải rayon thoáng nhẹ, ứng dụng bảng màu xanh lam – trắng lấy cảm hứng từ nghệ thuật gốm hoa lam truyền thống Việt Nam [1][2].',
    originAndHistory:
      'Kiểu dáng áo sơ mi cổ bẻ chữ V (Cuban / camp-collar shirt) là thiết kế thời trang hiện đại mang phong cách nghỉ dưỡng phương Tây. Riêng sắc lam coban trên nền sáng lấy cảm hứng từ dòng gốm hoa lam Việt Nam — từng đạt đỉnh cao kỹ thuật từ thế kỷ XIV–XVI tại trung tâm gốm Chu Đậu (Hải Dương) và Bát Tràng (Hà Nội) [1][2].',
    motifVsProductNote:
      'Nguồn gốc họa tiết: Mỹ thuật gốm hoa lam Việt Nam thế kỷ XIV–XVI (Chu Đậu, Bát Tràng — tư liệu Bảo tàng Lịch sử Quốc gia) [1][2]. Nguồn gốc trang phục: Áo sơ mi cổ Cuban hiện đại — KHÔNG phải cổ phục Việt Nam.',
    culturalSignificance:
      'Minh họa cách ứng dụng sắc độ và tinh thần mỹ thuật gốm cổ Việt Nam vào thời trang ứng dụng hàng ngày cho nam giới.',
    identifyingFeatures: [
      'Cổ bẻ chữ V mở thoáng (camp collar), tay ngắn, hàng cúc giữa thân và phom suông thoải mái.',
      'Họa tiết in sắc xanh lam trên nền vải mềm rủ gợi liên tưởng nét vẽ lam dưới men gốm cổ [1].',
    ],
    motifsAndSymbols:
      'Theo Bảo tàng Lịch sử Quốc gia, gốm Chu Đậu thế kỷ XIV–XVI đánh dấu các mốc kỹ thuật tiêu biểu như men ngọc, hoa nâu và đặc biệt là gốm hoa lam xuất khẩu rộng khắp; cùng thời kỳ đó, gốm cổ Bát Tràng (xuất hiện trong sử liệu từ thế kỷ XIV) cũng lưu giữ và phát triển tinh hoa gốm sứ Việt [1][2].',
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố du xuân, gặp gỡ bạn bè, du lịch hoặc chụp ảnh phong cách retro hiện đại.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Tây May Đo Cạp Cao hoặc Quần Jeans Ống Suông và Giày Loafer Da Đen hoặc Sneaker Trắng.',
      'Có thể thêm Kính Râm Oval Y2K khi dạo phố ngoài trời (lưu ý không mặc cổ mở rộng hoặc đeo kính râm nếu vào không gian lễ đền chùa trang nghiêm).',
    ],
    verifiedFactSummary:
      'Áo sơ mi Cuban là trang phục hiện đại (không phải cổ phục), sử dụng cảm hứng sắc độ từ dòng gốm hoa lam truyền thống Chu Đậu và Bát Tràng thế kỷ XIV–XVI (Bảo tàng Lịch sử Quốc gia).',
    sources: buildRefs('btls_gom_chudau', 'btls_gom_battrang'),
  },

  garment_tanktop_yem: {
    itemId: 'garment_tanktop_yem',
    itemName: 'Áo Tanktop Gân Cổ Yếm',
    category: 'garment',
    gender: 'nu',
    classification: 'heritage_inspired',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Áo tanktop cotton gân không tay mang phong cách thể thao hiện đại, có đường cắt cổ cao ôm nhẹ (halter/cổ yếm) gợi liên tưởng thị giác đến dáng cổ áo yếm xưa [1].',
    motifVsProductNote:
      'Cảm hứng hình khối: Đường cắt cổ cao khoét vai gợi nhớ dáng cổ áo yếm truyền thống phụ nữ Bắc Bộ [1]. Nguồn gốc sản phẩm: Áo tanktop cotton gân dệt kim hiện đại dùng cho thời trang ứng dụng, không mang cấu trúc cắt may hay chất liệu cổ truyền.',
    identifyingFeatures: [
      'Thiết kế không tay khoét vai gọn, cổ ôm cao dáng cổ yếm hiện đại.',
      'Chất liệu cotton gân tăm co giãn 4 chiều màu kem nhạt, dễ mặc đơn lẻ hoặc làm lớp lót layer.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố, gặp gỡ bạn bè, phối phong cách trẻ trung; KHÔNG phù hợp mặc đơn lẻ khi đi lễ đền chùa vì hở vai.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Jeans Ống Suông, Quần Jean Baggy Vintage hoặc Chân Váy Chữ A Kaki Cargo và Sneaker Trắng khi dạo phố.',
      'Nếu cần trang phục kín đáo cho dịp Lễ Đền Chùa, nên thay bằng Áo Dài, Áo Ngũ Thân hoặc Áo Giao Lĩnh có tay dài.',
    ],
    verifiedFactSummary:
      'Áo tanktop cotton gân là trang phục hiện đại mượn đường cắt cổ yếm gợi nhắc hình dáng áo yếm xưa; chỉ phù hợp dạo phố/gặp bạn bè, không mặc vào đền chùa.',
    sources: buildRefs('pvn_non_quaithao'),
  },

  garment_baby_tee: {
    itemId: 'garment_baby_tee',
    itemName: 'Áo Baby Tee Y2K',
    category: 'garment',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Áo thun dáng lửng ôm nhẹ theo phong cách thời trang Y2K đầu thập niên 2000, hướng tới sự trẻ trung và năng động trong phối đồ đường phố.',
    identifyingFeatures: [
      'Phom áo ngắn (cropped) ôm gọn thân trên, cổ tròn và tay ngắn.',
      'Chất liệu cotton co giãn, màu hồng pastel dễ tạo điểm nhấn tươi sáng.',
    ],
    usageContext: {
      contemporary:
        'Thích hợp cho gặp gỡ bạn bè, dạo phố, chụp ảnh phong cách Y2K; KHÔNG phù hợp đi lễ đền chùa do dáng lửng ôm sát.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Jean Ống Rộng Baggy Vintage, Quần Parachute Cargo hoặc Chân Váy Bồng Balloon Skirt và Sneaker Chunky Platform.',
      'Nếu muốn điểm xuyết nét Việt đương đại khi dạo phố, có thể phối cùng Quần Lụa Draping ống rộng và Túi Canvas Sài Gòn.',
    ],
    verifiedFactSummary:
      'Áo Baby Tee Y2K là thiết kế thời trang hiện đại mang tinh thần đường phố năng động; phù hợp dạo phố, gặp bạn bè và không dùng cho không gian lễ đền chùa.',
    sources: [],
  },

  garment_blazer_cropped: {
    itemId: 'garment_blazer_cropped',
    itemName: 'Áo Blazer Cropped Dáng Rộng',
    category: 'garment',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Áo khoác blazer dáng lửng hiện đại với cầu vai vuông cấu trúc, giúp tăng vẻ chỉn chu, sắc sảo cho cả trang phục đương đại lẫn bản phối giao thoa.',
    identifyingFeatures: [
      'Phom blazer lửng dáng rộng (cropped boxy), ve cổ sắc nét và cầu vai đứng.',
      'Chất liệu vải wool pha đứng phom màu xám đậm trung tính, dễ kết hợp nhiều bảng màu.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố, gặp gỡ bạn bè, không gian sáng tạo hoặc phối lịch sự hằng ngày.',
    },
    stylingSuggestions: [
      'Phối thanh lịch cùng Quần Tây May Đo Cạp Cao hoặc Chân Váy Xếp Ly Dáng Dài và Giày Loafer hoặc Mary Jane.',
      'Có thể kết hợp cùng Quần Lụa Trắng/Đen dáng suông để tạo độ tương phản thú vị giữa cấu trúc Âu phục và chất liệu mềm rủ.',
    ],
    verifiedFactSummary:
      'Áo Blazer Cropped là thiết kế thời trang hiện đại có cầu vai đứng, dễ phối thanh lịch cùng quần tây, chân váy dài hoặc quần lụa suông.',
    sources: [],
  },

  garment_somi_linen_nam_01: {
    itemId: 'garment_somi_linen_nam_01',
    itemName: 'Áo Sơ Mi Linen Cổ Trụ',
    category: 'garment',
    gender: 'nam',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Áo sơ mi nam dài tay cổ trụ tối giản bằng vải linen màu xanh ô liu, mang lại cảm giác thoáng nhẹ, tự nhiên và dễ ứng dụng trong nhiều hoàn cảnh.',
    identifyingFeatures: [
      'Cổ trụ thấp gọn gàng, tay dài và hàng cúc tối giản.',
      'Chất liệu linen tự nhiên thoáng khí, bề mặt có độ nhăn mộc nhẹ đặc trưng.',
    ],
    usageContext: {
      contemporary:
        'Linh hoạt cho dạo phố du xuân, gặp gỡ bạn bè, quán cà phê và các dịp cần sự lịch sự nhẹ nhàng.',
    },
    stylingSuggestions: [
      'Phối cùng Quần Tây May Đo Cạp Cao, Quần Jeans Ống Suông hoặc Quần Lụa Đen và Giày Loafer Da Đen hoặc Sneaker Trắng.',
      'Cổ trụ kín gọn giúp dễ kết hợp cùng Quạt Xếp Nan Tre theo tinh thần tối giản đương đại.',
    ],
    verifiedFactSummary:
      'Áo sơ mi linen cổ trụ là trang phục hiện đại tối giản, thoáng nhẹ, dễ kết hợp cùng quần tây, jeans hoặc phụ kiện thủ công khi dạo phố.',
    sources: [],
  },

  garment_blazer_nam_01: {
    itemId: 'garment_blazer_nam_01',
    itemName: 'Áo Blazer Nam Xanh Navy',
    category: 'garment',
    gender: 'nam',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Áo blazer nam hai khuy dáng đứng màu xanh navy cổ điển trong tủ đồ Âu phục hiện đại, mang lại vẻ lịch lãm và gọn gàng.',
    identifyingFeatures: [
      'Phom blazer đứng hai khuy, cầu vai gọn gàng, sắc xanh navy trung tính dễ phối.',
      'Chất liệu tuytsi đứng phom, phù hợp mặc trong các bối cảnh smart-casual hoặc dự tiệc.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp đi tiệc, gặp gỡ bạn bè, chúc Tết lịch sự hoặc sự kiện bán trang trọng.',
    },
    stylingSuggestions: [
      'Phối chuẩn lịch lãm cùng Quần Tây May Đo Cạp Cao và Giày Loafer Da Đen hoặc Chelsea Boots.',
      'Có thể phối trẻ trung hơn cùng Quần Jeans Ống Suông và Sneaker Trắng cho dịp du xuân dạo phố.',
    ],
    verifiedFactSummary:
      'Áo Blazer Nam Xanh Navy là thiết kế Âu phục đương đại lịch lãm, không có nguồn gốc cổ phục, phù hợp phong cách smart-casual và dự tiệc.',
    sources: [],
  },

  // =========================================================================
  // II. QUẦN & VÁY (11 ITEMS)
  // =========================================================================

  bottom_silk_01: {
    itemId: 'bottom_silk_01',
    itemName: 'Quần Lụa Trắng Dáng Suông',
    category: 'bottom',
    gender: 'unisex',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Quần lụa trắng ống suông rộng dài chạm mắt cá chân là lớp trang phục thân dưới chuẩn mực gắn bó lâu đời với áo ngũ thân và áo dài truyền thống [1][2].',
    originAndHistory:
      'Theo tư liệu Bảo tàng Phụ nữ Nam Bộ, cùng với cuộc cải cách y phục từ thời chúa Nguyễn Phúc Khoát (thế kỷ XVIII) và các quy chuẩn thời Nguyễn, lối mặc quần dài hai ống bên trong áo dài ngũ thân dần trở nên phổ biến trên cả nước [1]. Chất liệu lụa tơ tằm mềm rủ thừa hưởng từ truyền thống dệt lụa lâu đời tại Việt Nam, tiêu biểu như làng nghề dệt lụa Vạn Phúc (Hà Đông) [3].',
    culturalSignificance:
      'Quần lụa trắng mang lại sự kín đáo, thanh thoát và làm sáng tổng thể trang phục, giúp đường xẻ tà của áo dài và áo ngũ thân trở nên nhẹ nhàng, uyển chuyển [1][2].',
    identifyingFeatures: [
      'Ống quần suông rộng đều từ hông xuống gấu, dài chạm mắt cá chân.',
      'Chất liệu lụa mềm rủ màu trắng ngà/trắng sáng, tạo chuyển động mượt khi bước đi.',
    ],
    usageContext: {
      traditional:
        'Là phần quần chuẩn mực đi kèm áo ngũ thân, áo dài, áo Nhật Bình và nhiều lễ phục truyền thống [1][2].',
      contemporary:
        'Phù hợp cho mọi dịp trang trọng lẫn dạo phố: lễ Tết, lễ đền chùa, cưới hỏi và chụp ảnh di sản.',
    },
    stylingSuggestions: [
      'Kết hợp lý tưởng với Áo Dài Truyền Thống, Áo Ngũ Thân (nam/nữ), Áo Nhật Bình và Áo Giao Lĩnh.',
      'Đi cùng Guốc Mộc, Guốc Sơn Mài hoặc Giày Loafer để giữ gấu quần sạch và tôn chiều cao.',
    ],
    verifiedFactSummary:
      'Quần lụa trắng dáng suông là lớp trang phục dưới chuẩn mực đi cùng áo ngũ thân và áo dài từ thời chúa Nguyễn Phúc Khoát – triều Nguyễn, gắn với truyền thống dệt lụa Việt Nam.',
    sources: buildRefs('btpn_nguthan', 'btpn_aodai', 'bvhttdl_lua_vanphuc'),
  },

  bottom_silk_02: {
    itemId: 'bottom_silk_02',
    itemName: 'Quần Lụa Đen Đoan Trang',
    category: 'bottom',
    gender: 'unisex',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Quần lụa đen ống suông dài tạo độ tương phản nền nã, đĩnh đạc, đặc biệt quen thuộc khi mặc cùng áo bà ba, áo tứ thân và áo ngũ thân [1][2].',
    originAndHistory:
      'Gắn với lịch sử phổ biến của quần hai ống cùng áo ngũ thân từ thế kỷ XVIII–XIX và đời sống thường nhật Nam Bộ với bộ áo bà ba – quần đen [1][2]. Nghề dệt lụa truyền thống ở các làng nghề Việt Nam (như Vạn Phúc ở Bắc Bộ hay các dòng lụa đen thủ công Nam Bộ) góp phần tạo nên sắc đen trầm bền bỉ, dễ bảo quản [3].',
    culturalSignificance:
      'Sắc đen trầm tượng trưng cho sự giản dị, sạch sẽ, dễ ứng dụng trong lao động lẫn lễ nghi và làm nổi bật sắc màu của áo mặc trên [2].',
    identifyingFeatures: [
      'Ống suông thẳng, độ dài chạm mắt cá chân, kín đáo và gọn dáng.',
      'Vải lụa mờ màu đen tuyền có độ rủ vừa phải, dễ phối với hầu hết gam màu áo.',
    ],
    usageContext: {
      traditional:
        'Phổ biến rộng rãi cùng áo bà ba trong sinh hoạt Nam Bộ, cùng áo ngũ thân nam/nữ và là phương án thay thế gọn gàng cho váy đụp khi mặc áo tứ thân [1][2].',
      contemporary:
        'Phù hợp đi lễ đền chùa, chụp ảnh Tết, sự kiện văn hóa và cả phối giao thoa với áo sơ mi hiện đại.',
    },
    stylingSuggestions: [
      'Rất ăn ý với Áo Bà Ba Nam Bộ, Áo Tứ Thân Kinh Bắc, Áo Ngũ Thân Nam/Nữ và Áo Viên Lĩnh.',
      'Phối cùng Guốc Mộc (nữ) hoặc Giày Loafer Da Đen / Chelsea Boots (nam) để tạo trục chân liền mạch.',
    ],
    verifiedFactSummary:
      'Quần lụa đen ống suông là trang phục truyền thống gắn với áo bà ba Nam Bộ, áo ngũ thân và áo dài, nổi bật bởi sự kín đáo, nền nã và tính ứng dụng cao.',
    sources: buildRefs('btpn_nguthan', 'btlsqs_baba', 'bvhttdl_lua_vanphuc'),
  },

  bottom_draping_silk_pants: {
    itemId: 'bottom_draping_silk_pants',
    itemName: 'Quần Lụa Draping Ống Rộng Suông Bay',
    category: 'bottom',
    gender: 'nu',
    classification: 'modernized',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Quần lụa ống siêu rộng màu kem be ứng dụng kỹ thuật cắt draping đương đại trên tinh thần độ rủ thướt tha của quần lụa truyền thống [1].',
    identifyingFeatures: [
      'Ống quần rộng mềm tạo nếp rủ sóng tự nhiên khi di chuyển.',
      'Tông màu kem be dịu mắt, dễ dung hòa nhiều sắc độ áo từ trầm đến rực.',
    ],
    inheritedElements: [
      'Phom ống rộng dài chạm mắt cá và cảm giác bay bổng của quần lụa truyền thống mặc cùng áo dài [1].',
    ],
    modernElements: [
      'Kỹ thuật cắt rập draping hiện đại tạo độ xòe sóng lớn hơn quần lụa truyền thống.',
      'Có thể mặc độc lập như một item thời trang hiện đại cùng áo yếm cách tân hoặc blazer.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp chụp ảnh Tết, du xuân, gặp gỡ bạn bè và đi lễ đền chùa (khi kết hợp cùng áo kín cổ, kín vai).',
    },
    stylingSuggestions: [
      'Phối mềm mại cùng Áo Dài Truyền Thống, Áo Bà Ba hoặc Áo Yếm Lụa Cách Tân (dịp chụp ảnh/dạo phố).',
      'Nên đi cùng Guốc Mộc hoặc giày có gót nhẹ để giữ gấu quần không quét đất.',
    ],
    verifiedFactSummary:
      'Quần lụa draping ống rộng là biến tấu cách tân đương đại từ phom quần lụa suông truyền thống, giữ độ kín đáo và tăng hiệu ứng rủ mềm khi di chuyển.',
    sources: buildRefs('btpn_aodai'),
  },

  bottom_jeans_01: {
    itemId: 'bottom_jeans_01',
    itemName: 'Quần Jeans Ống Suông',
    category: 'bottom',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Quần denim ống suông dáng đứng là món đồ cơ bản của thời trang hiện đại, rất được ưa chuộng khi phối giao thoa (remix) cùng áo dài và áo bà ba.',
    identifyingFeatures: [
      'Chất liệu cotton denim đứng phom, bền chắc, ống suông thẳng từ đùi xuống cổ chân.',
      'Dễ tạo độ tương phản chất liệu thú vị khi đặt cạnh lụa, gấm hoặc đũi.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho du xuân dạo phố, gặp gỡ bạn bè, đi học, đi làm và các bản phối Việt phục remix đời thường.',
    },
    stylingSuggestions: [
      'Phối trẻ trung cùng Áo Dài Truyền Thống, Áo Dài Nam Cách Tân, Áo Bà Ba hoặc Áo Thun Họa Tiết Đông Sơn và Sneaker Trắng.',
      'Giữ phom ống suông vừa phải giúp tà áo dài vẫn rủ thẳng đẹp mà không bị phồng cộm.',
    ],
    verifiedFactSummary:
      'Quần Jeans Ống Suông là trang phục denim hiện đại, đứng phom và là lựa chọn phổ biến cho các bản phối giao thoa áo dài/áo bà ba dạo phố.',
    sources: [],
  },

  bottom_tailored_trousers: {
    itemId: 'bottom_tailored_trousers',
    itemName: 'Quần Tây May Đo Cạp Cao (Tailored Trousers)',
    category: 'bottom',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Quần tây may đo cạp cao có ly đứng thuộc dòng trang phục Âu phục hiện đại, giúp tôn chiều dài chân và giữ vẻ chỉn chu, thanh lịch.',
    identifyingFeatures: [
      'Cạp cao tôn dáng, ống đứng xếp ly gọn gàng.',
      'Chất liệu vải đứng form màu trung tính, chống nhăn tốt và dễ kết hợp nhiều kiểu áo.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho công sở, gặp gỡ bạn bè, du xuân thanh lịch, chúc Tết và cả không gian lễ nghi kín đáo.',
    },
    stylingSuggestions: [
      'Rất hợp khi phối cùng Áo Ngũ Thân Tay Chẽn (nam/nữ), Áo Dài Nam Cách Tân, Áo Sơ Mi Linen hoặc Áo Blazer.',
      'Đi cùng Giày Loafer Da Đen hoặc Chelsea Boots để hoàn thiện diện mạo tối giản chỉn chu.',
    ],
    verifiedFactSummary:
      'Quần Tây May Đo Cạp Cao là thiết kế Âu phục hiện đại, mang lại tỷ lệ gọn gàng khi phối cùng áo ngũ thân, áo dài cách tân hoặc blazer.',
    sources: [],
  },

  bottom_baggy_vintage_jeans: {
    itemId: 'bottom_baggy_vintage_jeans',
    itemName: 'Quần Jean Ống Rộng Baggy Vintage',
    category: 'bottom',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Quần denim wash xám phom baggy ống rộng mang tinh thần streetwear và Y2K hiện đại, tạo dáng phóng khoáng và cá tính.',
    identifyingFeatures: [
      'Chất liệu denim wash dày dặn, ống rộng tạo độ thụng tự nhiên ở cổ chân.',
      'Phong cách đường phố bụi bặm, nổi bật khi phối cùng giày đế dày.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp dạo phố, gặp gỡ bạn bè, chụp ảnh streetwear; ít phù hợp cho các nghi lễ truyền thống quá trang nghiêm.',
    },
    stylingSuggestions: [
      'Phối ăn ý cùng Áo Thun Họa Tiết Đông Sơn, Áo Baby Tee Y2K, Áo Tanktop hoặc Áo Bà Ba cách điệu và Sneaker Chunky Platform.',
      'Nếu phối với áo dài tà dài, nên chọn dáng áo gọn để tránh cảm giác nặng phần thân dưới.',
    ],
    verifiedFactSummary:
      'Quần Jean Baggy Vintage là thiết kế denim đường phố hiện đại, phù hợp phối streetwear năng động cùng áo thun, áo sơ mi hoặc remix dạo phố.',
    sources: [],
  },

  bottom_parachute_cargo: {
    itemId: 'bottom_parachute_cargo',
    itemName: 'Quần Parachute Cargo Pants Dù Siêu Rộng',
    category: 'bottom',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Quần vải dù ống siêu rộng có dây rút bo gấu thuộc phong cách techwear / streetwear hiện đại, nhẹ và thoải mái khi vận động.',
    identifyingFeatures: [
      'Chất liệu vải dù nhẹ micro-ripstop, phom phồng rộng và có dây rút điều chỉnh ở gấu quần.',
      'Túi hộp tiện ích mang đậm dấu ấn thời trang đường phố đương đại.',
    ],
    usageContext: {
      contemporary:
        'Thích hợp cho dạo phố cá tính, gặp gỡ bạn bè và hoạt động ngoài trời năng động.',
    },
    stylingSuggestions: [
      'Nên phối cùng các mẫu áo dáng gọn như Áo Baby Tee Y2K, Áo Tanktop Gân Cổ Yếm hoặc Áo Thun Họa Tiết Đông Sơn và Sneaker.',
      'Hạn chế phối cùng Áo Dài Truyền Thống vì độ phồng của vải dù dễ làm gãy nét rủ mềm mại của tà áo dài.',
    ],
    verifiedFactSummary:
      'Quần Parachute Cargo là thiết kế streetwear/techwear hiện đại bằng vải dù; hợp với áo dáng gọn và không nên ghép với áo dài tà mềm.',
    sources: [],
  },

  bottom_kaki_multipocket: {
    itemId: 'bottom_kaki_multipocket',
    itemName: 'Quần Kaki Cargo Multi-Pocket Phom Đứng',
    category: 'bottom',
    gender: 'nam',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Quần kaki túi hộp dáng đứng phong cách utility hiện đại dành cho nam, đề cao sự bền bỉ, khỏe khoắn và tiện dụng.',
    identifyingFeatures: [
      'Chất liệu kaki cotton chéo đứng phom màu xanh rêu trầm.',
      'Thiết kế nhiều túi hộp chức năng, cấu trúc gối khỏe khoắn.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố, du lịch, gặp gỡ bạn bè và phong cách streetwear nam tính.',
    },
    stylingSuggestions: [
      'Phối rất hợp cùng Áo Thun Họa Tiết Đông Sơn, Áo Sơ Mi Linen Cổ Trụ hoặc Áo Sơ Mi Cuban và Sneaker Trắng / Chelsea Boots.',
      'Không phù hợp ghép với các dòng cổ phục lễ nghi như Áo Ngũ Thân Tay Rộng hay Áo Viên Lĩnh.',
    ],
    verifiedFactSummary:
      'Quần Kaki Cargo Multi-Pocket là thiết kế utility hiện đại dành cho nam, phù hợp dạo phố cùng áo thun, sơ mi linen hoặc sơ mi Cuban.',
    sources: [],
  },

  bottom_skirt_pleated_maxi: {
    itemId: 'bottom_skirt_pleated_maxi',
    itemName: 'Chân Váy Xếp Ly Dáng Dài (Pleated Maxi Skirt)',
    category: 'bottom',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Chân váy maxi dáng dài dập ly nhỏ màu pastel mang vẻ mềm mại, nữ tính của thời trang hiện đại, đồng thời đủ kín đáo để phối cùng nhiều kiểu áo.',
    identifyingFeatures: [
      'Dáng dài qua bắp chân (maxi) kín gối, xếp ly dọc đều tạo hiệu ứng bay nhẹ.',
      'Tông màu pastel trung tính, chất liệu voan mềm dễ tạo cảm giác thanh thoát.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho chụp ảnh Tết, du xuân, gặp gỡ bạn bè và đủ kín gối để đi lễ đền chùa (khi phối cùng áo kín cổ, kín vai).',
    },
    stylingSuggestions: [
      'Có thể dùng thay quần lụa khi phối cách điệu cùng Áo Tứ Thân, Áo Dài Truyền Thống hoặc Áo Blazer Cropped.',
      'Kết hợp cùng Giày Mary Jane hoặc Guốc Mộc để giữ tinh thần nữ tính, nhẹ nhàng.',
    ],
    verifiedFactSummary:
      'Chân Váy Xếp Ly Dáng Dài là thiết kế hiện đại nữ tính, kín gối, có thể phối nhẹ nhàng cùng áo dài, áo tứ thân hoặc blazer.',
    sources: [],
  },

  bottom_skirt_cargo_a_line: {
    itemId: 'bottom_skirt_cargo_a_line',
    itemName: 'Chân Váy Chữ A Kaki Cargo Lửng',
    category: 'bottom',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Chân váy kaki chữ A dáng ngắn kết hợp chi tiết túi hộp và khóa kim loại theo phong cách streetwear / Y2K cá tính.',
    identifyingFeatures: [
      'Phom chữ A dáng lửng trên gối, vải kaki đứng form và chi tiết túi hộp hông.',
      'Điểm nhấn đai khóa kim loại mang tinh thần năng động, sắc sảo.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố, gặp gỡ bạn bè, chụp ảnh streetwear; KHÔNG phù hợp đi lễ đền chùa vì dáng ngắn trên gối.',
    },
    stylingSuggestions: [
      'Phối cân đối nhất cùng áo dáng ngắn như Áo Baby Tee Y2K, Áo Tanktop Gân Cổ Yếm hoặc Áo Blazer Cropped và Sneaker Chunky / Mary Jane.',
      'Không nên phối với cổ phục tà dài (Áo Dài, Áo Ngũ Thân, Áo Nhật Bình, Áo Giao Lĩnh) vì làm gãy tỷ lệ phom dáng.',
    ],
    verifiedFactSummary:
      'Chân Váy Chữ A Kaki Cargo Lửng là thiết kế streetwear hiện đại dáng ngắn trên gối; phù hợp phối cùng áo ngắn dạo phố, không dùng cho lễ đền chùa hay cổ phục tà dài.',
    sources: [],
  },

  bottom_skirt_balloon_bubble: {
    itemId: 'bottom_skirt_balloon_bubble',
    itemName: 'Chân Váy Bồng Balloon Skirt Thời Thượng',
    category: 'bottom',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Chân váy dáng ngắn gấu bo phồng (balloon / bubble skirt) là xu hướng thời trang hiện đại tạo hiệu ứng bồng bềnh trẻ trung.',
    identifyingFeatures: [
      'Dáng ngắn trên gối, phần gấu váy gập bo tạo độ phồng tròn nổi bật.',
      'Chất liệu taffeta giữ nếp tốt, sắc trắng kem dễ bắt sáng khi chụp ảnh.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp chụp ảnh thời trang trẻ, dạo phố và gặp gỡ bạn bè; KHÔNG phù hợp đi lễ đền chùa vì dáng ngắn trên gối.',
    },
    stylingSuggestions: [
      'Phối hợp lý cùng Áo Baby Tee Y2K, Áo Tanktop Gân Cổ Yếm, Áo Yếm Lụa Cách Tân hoặc Áo Blazer Cropped và Mary Jane / Sneaker.',
      'Tránh phối cùng cổ phục tà dài vì phom phồng ngắn sẽ làm cộm và lệch tỷ lệ của tà áo.',
    ],
    verifiedFactSummary:
      'Chân Váy Bồng Balloon Skirt là thiết kế thời trang hiện đại dáng ngắn phồng, phù hợp áo dáng gọn khi dạo phố và không dùng cho lễ đền chùa hoặc cổ phục tà dài.',
    sources: [],
  },

  // =========================================================================
  // III. GIÀY & GUỐC (8 ITEMS)
  // =========================================================================

  footwear_guoc_01: {
    itemId: 'footwear_guoc_01',
    itemName: 'Guốc Mộc Quai Nhung Đỏ',
    category: 'footwear',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Guốc mộc đế gỗ tự nhiên kết hợp quai nhung đỏ là kiểu giày dép truyền thống gắn bó sâu sắc với áo dài, áo tứ thân và áo bà ba của phụ nữ Việt [1].',
    originAndHistory:
      'Nghề đóng guốc mộc truyền thống phát triển mạnh tại nhiều địa phương Việt Nam từ cuối thế kỷ XIX – đầu thế kỷ XX, tiêu biểu như làng guốc mộc Bình Nhâm (Bình Dương) với lịch sử hơn 100 năm và các làng nghề Bắc Bộ [1]. Trong đời sống xưa, guốc mộc từng là vật dụng quen thuộc của đại chúng từ thành thị đến nông thôn [1].',
    culturalSignificance:
      'Âm thanh "lộc cộc" mộc mạc và dáng bước khoan thai trên đôi guốc gỗ đã đi vào ký ức văn hóa Việt Nam, gắn liền với hình ảnh tà áo dài và áo bà ba duyên dáng [1].',
    identifyingFeatures: [
      'Đế gỗ đẽo gọn nâng nhẹ gót chân giúp giữ gấu quần lụa không chạm đất.',
      'Quai nhung đỏ bắt ngang mu bàn chân mềm mại, tôn sắc da và hài hòa với bảng màu lễ Tết.',
    ],
    usageContext: {
      traditional:
        'Sử dụng rộng rãi trong sinh hoạt thường ngày, đi chợ, trẩy hội và lễ Tết xưa [1].',
      contemporary:
        'Lựa chọn chuẩn mực khi mặc Áo Dài, Áo Ngũ Thân, Áo Nhật Bình, Áo Tứ Thân hay Áo Bà Ba dịp lễ Tết, chụp ảnh di sản và đi lễ đền chùa (dễ tháo khi vào nội điện).',
    },
    stylingSuggestions: [
      'Phối hoàn hảo với mọi dòng cổ phục nữ truyền thống cùng Quần Lụa Trắng hoặc Quần Lụa Đen.',
      'Nếu lịch trình du xuân phải đi bộ quãng đường dài, có thể cân nhắc thay bằng Sneaker Trắng hoặc Loafer êm chân.',
    ],
    didYouKnow:
      'Theo Báo Ảnh Việt Nam (TTXVN), từ những năm 1900 guốc mộc đã rất phổ biến ở Nam Kỳ lục tỉnh; nhiều phụ nữ xưa sắm riêng 2–3 đôi guốc để phân biệt đôi đi chợ và đôi đi chơi lễ [1].',
    verifiedFactSummary:
      'Guốc mộc truyền thống gắn bó hơn một thế kỷ với đời sống và trang phục Việt Nam (tiêu biểu như làng nghề guốc mộc Bình Nhâm, Bình Dương), nổi bật với đế gỗ nâng gót và quai vải/nhung.',
    sources: buildRefs('vnanet_guocmoc'),
  },

  footwear_guoc_son_mai: {
    itemId: 'footwear_guoc_son_mai',
    itemName: 'Guốc Mộc Gót Vuốt Cong Sơn Mài',
    category: 'footwear',
    gender: 'nu',
    classification: 'modernized',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Đôi guốc gỗ thủ công cách tân gót vuốt cong thanh thoát, kết hợp nghề guốc mộc truyền thống với nghệ thuật sơn mài Việt Nam [1][2].',
    originAndHistory:
      'Kế thừa nghề đóng guốc mộc lâu đời (như làng guốc Bình Nhâm, Bình Dương) [1] và tinh hoa nghề sơn mài thủ công truyền thống Việt Nam — trong đó Nghề sơn mài ở Tương Bình Hiệp (Bình Dương) đã được Bộ Văn hóa, Thể thao và Du lịch công nhận là Di sản văn hóa phi vật thể quốc gia năm 2016 [2].',
    culturalSignificance:
      'Thể hiện sự giao thoa giữa hai nghề thủ công truyền thống (mộc và sơn mài) trong một thiết kế ứng dụng mang hơi thở thời trang đương đại [1][2].',
    identifyingFeatures: [
      'Đế gỗ tạo dáng gót vuốt cong sắc nét, tôn chiều cao và dáng bước uyển chuyển.',
      'Bề mặt phủ lớp sơn mài bóng sâu màu đỏ son trang trí họa tiết tinh xảo.',
    ],
    inheritedElements: [
      'Hình thức guốc gỗ truyền thống của người Việt [1].',
      'Cảm hứng thẩm mỹ và kỹ nghệ hoàn thiện bề mặt từ nghề sơn mài truyền thống Việt Nam [2].',
    ],
    modernElements: [
      'Thiết kế gót vuốt cong cách điệu theo thẩm mỹ giày cao gót đương đại.',
      'Mũi và quai ôm chân chắc chắn hơn để phù hợp trang phục sự kiện hiện đại.',
    ],
    usageContext: {
      contemporary:
        'Rất phù hợp chụp ảnh Tết, dự tiệc, lễ ăn hỏi, mặc cùng Áo Dài, Áo Nhật Bình hoặc Áo Ngũ Thân.',
    },
    stylingSuggestions: [
      'Phối sang trọng cùng Áo Nhật Bình, Áo Dài Truyền Thống hoặc Áo Ngũ Thân và Quần Lụa Trắng/Đen.',
      'Hài hòa khi đi lễ đền chùa nhờ kiểu dáng kín đáo, trang nhã và dễ tháo.',
    ],
    scholarlyNotes:
      'Chi tiết "phủ sơn mài 7 lớp" trong mô tả sản phẩm là thông số hoàn thiện mang tính thiết kế riêng của mẫu guốc, không phải quy chuẩn lịch sử cố định của mọi sản phẩm sơn mài truyền thống.',
    verifiedFactSummary:
      'Guốc mộc gót cong sơn mài là thiết kế cách tân kết hợp nghề guốc mộc truyền thống với nghệ thuật sơn mài Việt Nam (Nghề sơn mài Tương Bình Hiệp là Di sản văn hóa phi vật thể quốc gia năm 2016).',
    sources: buildRefs('vnanet_guocmoc', 'bcp_sonmai'),
  },

  footwear_sneaker_01: {
    itemId: 'footwear_sneaker_01',
    itemName: 'Sneaker Trắng Thể Thao',
    category: 'footwear',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Đôi giày thể thao cổ thấp màu trắng tối giản thuộc thời trang hiện đại, êm chân và linh hoạt bậc nhất khi phối Việt phục dạo phố.',
    identifyingFeatures: [
      'Thiết kế cổ thấp gọn gàng, sắc trắng trung tính dễ hòa hợp hầu hết bảng màu.',
      'Đế cao su êm ái giúp di chuyển cả ngày và giữ tà áo dài/quần suông gọn sạch.',
    ],
    usageContext: {
      contemporary:
        'Lý tưởng cho du xuân dạo phố, đi bộ nhiều, gặp gỡ bạn bè và các bản phối giao thoa hiện đại.',
    },
    stylingSuggestions: [
      'Rất hợp khi phối Áo Dài hoặc Áo Ngũ Thân cùng Quần Jeans Ống Suông hoặc Quần Lụa cho lịch trình du xuân năng động.',
      'Phù hợp cho cả nam và nữ khi mặc Áo Bà Ba, Áo Sơ Mi Linen hoặc Áo Thun Họa Tiết Đông Sơn.',
    ],
    verifiedFactSummary:
      'Sneaker Trắng Thể Thao là giày hiện đại tối giản, êm chân và là lựa chọn ứng dụng cao cho phong cách Việt phục remix dạo phố.',
    sources: [],
  },

  footwear_loafer_01: {
    itemId: 'footwear_loafer_01',
    itemName: 'Giày Loafer Da Đen',
    category: 'footwear',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Giày lười da đen đế thấp kiểu Âu phục cổ điển, mang lại vẻ lịch thiệp, gọn gàng và rất dễ kết hợp cùng trang phục truyền thống trong bối cảnh hiện đại.',
    identifyingFeatures: [
      'Phom giày lười không dây (slip-on) dễ mang tháo, mũi tròn gọn lịch sự.',
      'Chất liệu da đen tối giản, tạo điểm chốt trầm ổn cho phần thân dưới.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp đi lễ đền chùa (dễ tháo giày), chúc Tết, dự sự kiện văn hóa, tọa đàm và du xuân thanh lịch.',
    },
    stylingSuggestions: [
      'Lựa chọn hàng đầu cho nam giới mặc Áo Ngũ Thân, Áo Giao Lĩnh, Áo Viên Lĩnh hoặc Áo Dài Nam Cách Tân.',
      'Phù hợp với nữ giới theo đuổi phong cách tối giản (minimal) khi mặc Áo Ngũ Thân hoặc Áo Blazer.',
    ],
    verifiedFactSummary:
      'Giày Loafer Da Đen là giày da hiện đại tối giản, dễ tháo và rất hài hòa với áo ngũ thân, áo dài nam và trang phục lịch sự.',
    sources: [],
  },

  footwear_chunky_platform: {
    itemId: 'footwear_chunky_platform',
    itemName: 'Giày Sneaker Chunky Platform Độn Đế',
    category: 'footwear',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Giày sneaker đế dày độn chiều cao khoảng 5 cm theo xu hướng streetwear hiện đại, tạo dáng khỏe khoắn và giúp nâng tà áo dài khi đi phố.',
    identifyingFeatures: [
      'Đế EVA đúc dày dặn có rãnh bám, nhẹ chân nhưng tạo điểm nhấn thị giác mạnh.',
      'Tông trắng trung tính giúp cân bằng độ nổi bật của phom giày lớn.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp dạo phố du xuân, gặp gỡ bạn bè, chụp ảnh phong cách Y2K / streetwear.',
    },
    stylingSuggestions: [
      'Phối nổi bật cùng Quần Jean Baggy Vintage, Quần Parachute Cargo hoặc bản phối Áo Dài + Quần Jeans Ống Suông.',
      'Với các lễ nghi trang trọng như lễ gia tiên hay đền chùa, nên ưu tiên giày đế gọn như Loafer hoặc Guốc Mộc.',
    ],
    verifiedFactSummary:
      'Sneaker Chunky Platform là giày thể thao đế dày hiện đại giúp tăng chiều cao và tạo điểm nhấn streetwear khi dạo phố.',
    sources: [],
  },

  footwear_loafer_metal_buckle: {
    itemId: 'footwear_loafer_metal_buckle',
    itemName: 'Giày Loafer Da Bóng Đính Khóa Kim Loại',
    category: 'footwear',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Giày lười da bóng đính khóa kim loại (horsebit loafer) mang phong cách cổ điển phương Tây (retro academia), tạo điểm nhấn sáng tinh tế ở mũi chân.',
    identifyingFeatures: [
      'Bề mặt da bóng màu đen kết hợp khóa kim loại mạ vàng gọn gàng.',
      'Phom giày đứng, dễ xỏ và tạo cảm giác sang trọng nhẹ nhàng.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp du xuân phố cổ, dự tiệc, chúc Tết, gặp gỡ bạn bè và đi lễ trang trọng.',
    },
    stylingSuggestions: [
      'Rất hợp cùng Áo Ngũ Thân (nam/nữ), Áo Dài Nam Cách Tân, Áo Blazer và Quần Tây May Đo hoặc Quần Lụa.',
    ],
    verifiedFactSummary:
      'Loafer Da Bóng Khóa Kim Loại là thiết kế giày hiện đại phong cách cổ điển phương Tây, phù hợp phối lịch thiệp cùng áo ngũ thân và quần tây/quần lụa.',
    sources: [],
  },

  footwear_mary_jane_double_strap: {
    itemId: 'footwear_mary_jane_double_strap',
    itemName: 'Giày Mary Jane Quai Đôi Đế Dày',
    category: 'footwear',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Giày bít mũi quai ngang đôi (Mary Jane) màu đỏ cherry đậm mang nét nữ tính, cổ điển phương Tây và rất dễ tạo diện mạo trẻ trung khi phối cùng Việt phục.',
    identifyingFeatures: [
      'Mũi tròn cổ điển, hai quai mảnh cài khóa ngang mu bàn chân và đế dày êm ái.',
      'Sắc đỏ cherry trầm dễ đồng điệu với bảng màu lễ Tết.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp chụp ảnh Tết, du xuân dạo phố, gặp gỡ bạn bè và phối phong cách nữ tính hoặc retro.',
    },
    stylingSuggestions: [
      'Phối duyên dáng cùng Áo Dài Truyền Thống, Áo Tứ Thân cách điệu với Chân Váy Xếp Ly Dáng Dài hoặc Áo Yếm Lụa Cách Tân.',
    ],
    verifiedFactSummary:
      'Giày Mary Jane Quai Đôi là thiết kế giày nữ cổ điển phương Tây, tạo điểm nhấn nữ tính khi phối giao thoa cùng áo dài hoặc chân váy dài.',
    sources: [],
  },

  footwear_chelsea_boots: {
    itemId: 'footwear_chelsea_boots',
    itemName: 'Boots Da Cổ Lửng Chelsea Boots',
    category: 'footwear',
    gender: 'nam',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Đôi boots da cổ lửng ôm cổ chân có mảng thun hông đặc trưng của thời trang Âu phục hiện đại, giúp nam giới giữ dáng đứng mạnh mẽ và chỉn chu.',
    identifyingFeatures: [
      'Cổ lửng ôm gọn mắt cá chân, không dây buộc, bề mặt da đen lì tối giản.',
      'Đế vững chắc, tạo chiều cao nhẹ và vẻ nam tính sắc nét.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dự tiệc, chụp ảnh Tết, du xuân trời se lạnh và phối hiện đại cùng áo dài/ngũ thân nam.',
    },
    stylingSuggestions: [
      'Phối rất đĩnh đạc cùng Áo Ngũ Thân Nam, Áo Viên Lĩnh, Áo Blazer Nam và Quần Tây May Đo hoặc Quần Lụa Đen.',
    ],
    verifiedFactSummary:
      'Chelsea Boots là kiểu giày boots da hiện đại của nam giới, tạo dáng đứng lịch lãm khi kết hợp cùng áo ngũ thân nam, áo dài nam hoặc blazer.',
    sources: [],
  },

  // =========================================================================
  // IV. KHĂN, NÓN & PHỤ KIỆN (10 ITEMS)
  // =========================================================================

  headwear_khanvan_01: {
    itemId: 'headwear_khanvan_01',
    itemName: 'Khăn Vấn Nhung',
    category: 'headwear',
    gender: 'unisex',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Khăn vấn (gần gũi với dòng khăn xếp / khăn đóng) là phụ kiện đội đầu truyền thống ôm gọn quanh đầu, tạo diện mạo đoan trang khi mặc cùng áo dài, áo ngũ thân và áo Nhật Bình [1][2].',
    originAndHistory:
      'Tục vấn khăn và đội khăn xếp gắn bó lâu đời với trang phục truyền thống người Việt từ thời Nguyễn đến nay, xuất hiện trong cả thường phục trang trọng lẫn lễ phục cưới hỏi, tế lễ [1][2]. Tại miền Bắc, nghề làm khăn xếp thủ công truyền thống vẫn được lưu giữ qua nhiều thế hệ tại thôn Giáp Nhất (Nam Trực, Nam Định) [1].',
    culturalSignificance:
      'Theo các nghệ nhân làng Giáp Nhất (Báo Nhân Dân), khăn xếp truyền thống có loại dành cho nam, cho nữ và loại dùng chung; các nếp khăn đan nhau phía trước tạo thành hình chữ "nhân" gửi gắm quan niệm về nhân đức con người [1].',
    identifyingFeatures: [
      'Dáng vòng khăn ôm gọn quanh trán và tóc, giữ khuôn mặt sáng và ngay ngắn.',
      'Mẫu trong studio sử dụng vải nhung đỏ trầm mềm mại, dễ phối lễ Tết (biến thể hiện đại gọn nhẹ hơn so với khăn tự quấn nhiều vòng dài xưa).',
    ],
    usageContext: {
      traditional:
        'Đi kèm áo ngũ thân, áo dài và trang phục lễ nghi trong dịp Tết, cưới hỏi, lễ hội và triều nghi thời Nguyễn [1][2].',
      contemporary:
        'Rất phù hợp chụp ảnh Tết, lễ gia tiên, cưới hỏi truyền thống và đi lễ đền chùa cùng Áo Dài, Áo Ngũ Thân hoặc Áo Nhật Bình.',
    },
    stylingSuggestions: [
      'Phối chuẩn mực với Áo Nhật Bình Cung Đình, Áo Ngũ Thân (nam/nữ), Áo Dài Truyền Thống và Áo Viên Lĩnh.',
      'Phụ kiện đội đầu là tùy chọn — nếu theo đuổi phong cách tối giản dạo phố, bạn hoàn toàn có thể để đầu thoáng.',
    ],
    didYouKnow:
      'Nghề làm khăn xếp thủ công ở thôn Giáp Nhất (Nam Định) trải qua 7 công đoạn tỉ mỉ từ cắt cốt, may vải đến quấn xếp 7–9 vòng tùy giới tính và lứa tuổi [1].',
    verifiedFactSummary:
      'Khăn vấn / khăn xếp là phụ kiện đội đầu truyền thống gắn với áo dài và áo ngũ thân (tiêu biểu là nghề làm khăn xếp làng Giáp Nhất, Nam Định với nếp xếp hình chữ "nhân").',
    sources: buildRefs('nd_khanxep', 'btls_trangphuc_cungdinh'),
  },

  headwear_nonla_01: {
    itemId: 'headwear_nonla_01',
    itemName: 'Nón Lá Xứ Huế',
    category: 'headwear',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Nón lá xứ Huế nổi tiếng với dáng chóp thanh thoát, mỏng nhẹ và kỹ thuật chằm tinh xảo, là biểu tượng dịu dàng gắn bó với tà áo dài và đời sống Việt Nam [1].',
    originAndHistory:
      'Nghề chằm nón lá ở Huế hình thành lâu đời tại nhiều làng nghề dọc lưu vực sông Hương như Tây Hồ, Phủ Cam, Đốc Sơ, Mỹ Lam, Dạ Lê [1]. Đặc biệt, dòng nón bài thơ sáng tạo tại xứ Huế có các câu thơ và hình ảnh ép giữa hai lớp lá hiện lên mờ ảo khi soi dưới ánh nắng.',
    culturalSignificance:
      'Theo Cổng Thông tin Điện tử tỉnh Thừa Thiên Huế, tuy không phải quốc huy chính thức nhưng chiếc nón lá đã trở thành hình ảnh nhận diện quen thuộc gợi nhớ ngay tới đất nước và con người Việt Nam [1].',
    identifyingFeatures: [
      'Hình chóp cân đối, đường kính gọn thanh thoát, mỏng nhẹ và có quai lụa buộc dưới cằm.',
      'Chế tác thủ công từ lá nón/lá gồi chọn lọc sấy ủi phẳng, chằm đều trên hệ vành tre mảnh.',
    ],
    usageContext: {
      traditional:
        'Vật dụng che nắng che mưa thiết yếu trong sinh hoạt thường ngày, chợ quê và lễ hội khắp ba miền, đặc biệt nổi tiếng tại Huế [1].',
      contemporary:
        'Rất đẹp khi chụp ảnh Tết ngoài trời, du xuân cùng Áo Dài Truyền Thống và Áo Bà Ba Nam Bộ.',
    },
    stylingSuggestions: [
      'Phối hài hòa cùng Áo Dài Truyền Thống, Áo Bà Ba Nam Bộ và Túi Cói Đan Tay.',
      'Tháo nón cầm tay khi bước vào nội điện đền chùa hoặc không gian trong nhà.',
    ],
    verifiedFactSummary:
      'Nón lá xứ Huế là sản phẩm thủ công truyền thống lâu đời từ các làng nghề chằm nón Huế, mang dáng chóp thanh thoát gắn bó với áo dài và hình ảnh văn hóa Việt Nam.',
    sources: buildRefs('huegov_nonla', 'bcp_aodai_hue'),
  },

  headwear_nonquaithao_01: {
    itemId: 'headwear_nonquaithao_01',
    itemName: 'Nón Quai Thao Kinh Bắc',
    category: 'headwear',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Nón quai thao (nón thúng quai thao) có vành tròn rộng, đỉnh phẳng cùng dải quai thao dệt lụa rủ mềm, là điểm nhấn biểu tượng đi kèm áo tứ thân vùng Kinh Bắc [1][2].',
    originAndHistory:
      'Theo Báo Phụ nữ Việt Nam, một chiếc nón quai thao truyền thống là sự kết hợp tinh xảo của hai làng nghề nổi tiếng: phần nón thúng rộng vành thường đặt từ làng Chuông (Thanh Oai, Hà Nội), còn dây quai thao dệt lụa tết nút và quả cù tua rủ là tuyệt kỹ của làng Triều Khúc (Hà Nội) [1].',
    culturalSignificance:
      'Chiếc nón quai thao cùng bộ áo tứ thân là hai dấu ấn thị giác nổi bật trong không gian sinh hoạt văn hóa Quan họ Kinh Bắc [1][2]. Lưu ý: Danh hiệu Di sản văn hóa phi vật thể đại diện của nhân loại (2009) của UNESCO được trao cho Dân ca Quan họ Bắc Ninh, còn nón quai thao là phụ kiện truyền thống gắn bó mật thiết với di sản ấy [3].',
    identifyingFeatures: [
      'Vành nón tròn lớn, mặt đỉnh phẳng như miệng thúng, đan lá dày dặn sắc nét.',
      'Dải quai thao dệt bằng sợi tơ/lụa tết nút công phu, có quả cù và tua rủ hai bên [1].',
    ],
    usageContext: {
      traditional:
        'Phụ kiện đội đầu trang trọng của phụ nữ Bắc Bộ trong ngày hội xuân, lễ làng và các canh hát Quan họ [1][2].',
      contemporary:
        'Phù hợp cho chụp ảnh hội xuân Bắc Bộ, biểu diễn nghệ thuật dân gian và tái hiện không gian Quan họ.',
    },
    stylingSuggestions: [
      'Phối chuẩn mực nhất cùng Áo Tứ Thân Kinh Bắc, Quần Lụa Đen, Guốc Mộc và Quạt Xếp Nan Tre.',
      'KHÔNG phối Nón Quai Thao cùng Áo Bà Ba Nam Bộ hoặc Áo Nhật Bình Cung Đình Huế để giữ đúng chuẩn mực văn hóa vùng miền và lễ nghi.',
    ],
    didYouKnow:
      'Theo tư liệu Báo Phụ nữ Việt Nam, dây quai thao truyền thống làng Triều Khúc có thể dài tới 2–3 thước, mỗi đầu tết hai quả cù to bằng ngón tay cái kèm tua rủ dài khoảng 25 cm cắt bằng tăm tắp [1].',
    verifiedFactSummary:
      'Nón quai thao kết hợp nón thúng làng Chuông và dây thao dệt lụa làng Triều Khúc, là phụ kiện truyền thống đi kèm áo tứ thân trong không gian văn hóa Quan họ Kinh Bắc.',
    sources: buildRefs('pvn_non_quaithao', 'btls_quanho', 'unesco_quanho'),
  },

  acc_quatxep_01: {
    itemId: 'acc_quatxep_01',
    itemName: 'Quạt Xếp Nan Tre',
    category: 'accessory',
    gender: 'unisex',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Quạt xếp nan tre giấy bồi là vật dụng làm mát và phụ kiện cầm tay truyền thống thanh nhã, kết tinh từ nghề thủ công chẻ nan tre lâu đời của Việt Nam [1].',
    originAndHistory:
      'Nghề làm quạt giấy nan tre đã tồn tại hàng trăm năm tại các làng nghề truyền thống, tiêu biểu là đất "bách nghệ" Chàng Sơn (Thạch Thất, Hà Nội) [1]. Để làm ra chiếc quạt bền dẻo, người thợ chọn tre già đem ngâm nước nhiều tháng, chẻ nan đều tay, vót nhẵn rồi dán giấy bồi hoặc vải lụa và vẽ trang trí [1].',
    culturalSignificance:
      'Không chỉ phục vụ sinh hoạt ngày hè, chiếc quạt nan tre vẽ hoa sen, thư pháp hay phong cảnh còn mang tính thẩm mỹ tao nhã, gắn với nghệ thuật biểu diễn truyền thống và phong thái nho nhã của người Việt xưa [1].',
    identifyingFeatures: [
      'Khung nan tre vót mảnh đều, đóng chốt xòe gấp gọn gàng.',
      'Bề mặt giấy bồi vẽ họa tiết hoa sen dịu mắt, nhẹ tay khi cầm tạo dáng.',
    ],
    usageContext: {
      traditional:
        'Vật dụng hằng ngày, phụ kiện đi lễ hội, đạo cụ sân khấu dân gian và món đồ quen thuộc của nho sĩ xưa [1].',
      contemporary:
        'Phụ kiện đa năng cho cả nam và nữ khi mặc Áo Dài, Áo Ngũ Thân, Áo Giao Lĩnh, Áo Viên Lĩnh, Áo Tứ Thân hay Áo Nhật Bình dịp Tết, dạo phố và đi lễ.',
    },
    stylingSuggestions: [
      'Dễ dàng kết hợp với hầu hết mọi dòng Việt phục truyền thống lẫn bản phối giao thoa đương đại.',
      'Nhã nhặn, phù hợp cả trong bối cảnh đi lễ đền chùa hoặc tham quan di tích.',
    ],
    verifiedFactSummary:
      'Quạt xếp nan tre kế thừa nghề làm quạt giấy truyền thống hàng trăm năm (tiêu biểu là làng Chàng Sơn, Hà Nội) với quy trình ngâm tre nhiều tháng, chẻ nan và dán giấy thủ công.',
    sources: buildRefs('vnanet_quat_changson'),
  },

  acc_tuicoi_01: {
    itemId: 'acc_tuicoi_01',
    itemName: 'Túi Cói Đan Tay',
    category: 'accessory',
    gender: 'nu',
    classification: 'traditional',
    verificationStatus: 'verified_sources',
    shortIntro:
      'Túi cói đan tay từ sợi cói tự nhiên mang vẻ mộc mạc, thân thiện môi trường, tiếp nối truyền thống nghề trồng và đan cói lâu đời của Việt Nam [1].',
    originAndHistory:
      'Nghề chế biến và đan dệt cói gắn bó lâu đời với các vùng ven biển và đồng bằng Việt Nam; tiêu biểu là Nghề cói Kim Sơn (Ninh Bình) hình thành gắn với công cuộc khai hoang lấn biển năm 1829 và đã được Bộ Văn hóa, Thể thao và Du lịch công nhận là Di sản văn hóa phi vật thể quốc gia năm 2024 [1]. Từ chiếu cói truyền thống, các nghệ nhân đã phát triển thêm nhiều sản phẩm thủ công ứng dụng như làn, giỏ và túi cói [1].',
    culturalSignificance:
      'Tôn vinh sự khéo léo của bàn tay thợ thủ công nông thôn Việt Nam trong việc biến nguyên liệu tự nhiên giản dị thành vật dụng bền đẹp và gần gũi với đời sống [1].',
    identifyingFeatures: [
      'Đan thủ công từ sợi cói phơi khô tự nhiên màu vàng rơm ấm áp.',
      'Phom túi gọn nhẹ, quai xách chắc chắn, dễ đựng vật dụng cá nhân khi du xuân.',
    ],
    usageContext: {
      traditional:
        'Bắt nguồn từ kỹ nghệ đan làn, giỏ, chiếu cói phục vụ đời sống sinh hoạt nông thôn Việt Nam [1].',
      contemporary:
        'Phụ kiện lý tưởng khi mặc Áo Bà Ba, Áo Dài dạo chợ hoa, du xuân ngoài trời hoặc phối đồ vintage/minimal.',
    },
    stylingSuggestions: [
      'Phối rất ăn ý cùng Áo Bà Ba Nam Bộ, Nón Lá Xứ Huế và Guốc Mộc.',
      'Cũng phù hợp phối cùng Áo Dài Truyền Thống tông màu ấm hoặc trắng ngà khi du xuân.',
    ],
    verifiedFactSummary:
      'Túi cói đan tay kế thừa nghề thủ công truyền thống từ cây cói tự nhiên (Nghề cói Kim Sơn, Ninh Bình được công nhận là Di sản văn hóa phi vật thể quốc gia năm 2024).',
    sources: buildRefs('bcp_coi_kimson'),
  },

  acc_tote_01: {
    itemId: 'acc_tote_01',
    itemName: 'Túi Canvas Sài Gòn',
    category: 'accessory',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Túi vải bố canvas dáng tote hiện đại in chữ Sài Gòn, gọn nhẹ và tiện lợi để đựng đồ cá nhân trong các hoạt động thường ngày.',
    identifyingFeatures: [
      'Chất liệu vải bố canvas mộc màu kem bền chắc, quai đeo vai thoải mái.',
      'Họa tiết chữ đồ họa đương đại mang tinh thần đô thị trẻ trung.',
    ],
    usageContext: {
      contemporary:
        'Rất tiện lợi cho du xuân dạo phố, gặp gỡ bạn bè, đi cà phê hoặc tham quan bảo tàng.',
    },
    stylingSuggestions: [
      'Phối năng động cùng Áo Dài + Quần Jeans + Sneaker Trắng, Áo Ngũ Thân dạo phố hoặc Áo Thun Họa Tiết Đông Sơn.',
      'Tránh mang túi quá lớn khi chụp ảnh lễ phục cung đình như Áo Nhật Bình.',
    ],
    verifiedFactSummary:
      'Túi Canvas Sài Gòn là phụ kiện vải bố hiện đại tiện dụng cho dạo phố và các bản phối Việt phục ứng dụng đời thường.',
    sources: [],
  },

  acc_kinhram_y2k: {
    itemId: 'acc_kinhram_y2k',
    itemName: 'Kính Râm Oval Y2K',
    category: 'accessory',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Mắt kính râm dáng oval gọng kim loại bạc mang phong cách Y2K hiện đại, giúp chắn nắng ngoài trời và tạo điểm nhấn thời trang cá tính.',
    identifyingFeatures: [
      'Tròng oval gọn mảnh, gọng kim loại sáng nhẹ đặc trưng thẩm mỹ đầu thập niên 2000.',
      'Dễ tạo tương phản thú vị khi kết hợp cùng áo dài hoặc áo bà ba dạo phố.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho dạo phố ngoài trời, chụp ảnh thời trang và gặp gỡ bạn bè; cần THÁO kính khi bước vào nội điện đền chùa dâng hương.',
    },
    stylingSuggestions: [
      'Phối đẹp cùng Áo Dài remix với Quần Jeans & Sneaker, Áo Sơ Mi Cuban hoặc Áo Baby Tee Y2K.',
      'Lưu ý tháo cất kính râm khi vào không gian thờ tự tôn nghiêm để giữ phép lịch sự.',
    ],
    verifiedFactSummary:
      'Kính Râm Oval Y2K là phụ kiện thời trang hiện đại cho dạo phố ngoài trời; cần tháo bỏ khi bước vào nội điện đền chùa.',
    sources: [],
  },

  acc_silver_shoulder_bag: {
    itemId: 'acc_silver_shoulder_bag',
    itemName: 'Túi Kẹp Nách Da Bóng Y2K (Silver Metallic Shoulder Bag)',
    category: 'accessory',
    gender: 'nu',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Túi kẹp nách dáng baguette ánh bạc metallic thuộc xu hướng Y2K hiện đại, tạo điểm sáng nổi bật cho các bản phối phố cá tính.',
    identifyingFeatures: [
      'Phom túi baguette nhỏ gọn đeo sát vai, bề mặt da PU tráng gương ánh bạc.',
      'Bắt sáng mạnh dưới nắng và ánh đèn đô thị.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp gặp gỡ bạn bè, dạo phố, chụp ảnh concept Cyber Y2K; không phù hợp không gian lễ nghi truyền thống quá trang nghiêm.',
    },
    stylingSuggestions: [
      'Phối ăn ý cùng Áo Baby Tee Y2K, Áo Blazer Cropped, hoặc bản phối Áo Dài remix hiện đại cùng giày trắng/đen.',
    ],
    verifiedFactSummary:
      'Túi Kẹp Nách Ánh Bạc Y2K là phụ kiện thời trang hiện đại mang tinh thần đô thị 2000s, hợp phong cách Y2K và remix dạo phố.',
    sources: [],
  },

  acc_futuristic_cyber_shades: {
    itemId: 'acc_futuristic_cyber_shades',
    itemName: 'Kính Râm Ma Trận Gọng Vuốt Bạc (Futuristic Cyber Shades)',
    category: 'accessory',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Kính râm gọng vuốt kim loại tròng gương mang phong cách cyberpunk tương lai, tạo điểm nhấn phá cách rõ rệt cho thời trang đường phố.',
    identifyingFeatures: [
      'Gọng mảnh uốn góc sắc sảo, tròng phản quang ánh bạc hiện đại.',
      'Tạo hiệu ứng tương phản thị giác mạnh trong các bộ ảnh sáng tạo.',
    ],
    usageContext: {
      contemporary:
        'Chỉ phù hợp cho chụp ảnh concept phá cách, dạo phố hoặc gặp gỡ bạn bè; cần THÁO kính khi vào đền chùa hay không gian thờ tự.',
    },
    stylingSuggestions: [
      'Phối cùng phong cách Cyber Y2K hoặc Streetwear (Áo Thun Đông Sơn, Áo Baby Tee, Quần Baggy/Parachute).',
      'Không sử dụng trong bối cảnh Lễ Đền Chùa Đầu Năm.',
    ],
    verifiedFactSummary:
      'Kính Râm Ma Trận là phụ kiện cyberpunk hiện đại cho chụp ảnh phố phá cách; cần tháo kính khi vào không gian đền chùa tôn nghiêm.',
    sources: [],
  },

  acc_pearl_punk_choker: {
    itemId: 'acc_pearl_punk_choker',
    itemName: 'Vòng Cổ Hạt Ngọc Trai Mix Xích Punk (Pearl Chain Choker)',
    category: 'accessory',
    gender: 'unisex',
    classification: 'modern',
    verificationStatus: 'modern_design_no_heritage_claim',
    shortIntro:
      'Vòng cổ choker hiện đại kết hợp hai chất liệu đối lập — hạt ngọc trai thanh lịch và mắt xích kim loại punk — tạo nét cá tính giao thoa.',
    identifyingFeatures: [
      'Thiết kế ôm sát cổ (choker), nửa chuỗi hạt ngọc trai nhân tạo phối nửa xích thép không gỉ.',
      'Dễ tạo điểm nhấn vùng cổ với áo cổ tròn, cổ chữ V hoặc cổ yếm.',
    ],
    usageContext: {
      contemporary:
        'Phù hợp cho gặp gỡ bạn bè, dạo phố và chụp ảnh thời trang cá tính.',
    },
    stylingSuggestions: [
      'Phối nổi bật cùng Áo Baby Tee, Áo Tanktop Cổ Yếm, Áo Sơ Mi Cuban hoặc Áo Blazer.',
      'Lưu ý khi mặc áo cổ đứng cao (Áo Dài, Áo Ngũ Thân), choker bản to có thể đè lên viền cổ lập lĩnh nên cần cân nhắc tiết chế.',
    ],
    verifiedFactSummary:
      'Vòng Cổ Ngọc Trai Mix Xích Punk là trang sức thời trang hiện đại mang phong cách phá cách, dễ tạo điểm nhấn với áo cổ mở hoặc cổ tròn.',
    sources: [],
  },
};

const GARMENT_TYPE_DEFAULT_ITEM_ID: Partial<Record<GarmentType, string>> = {
  ao_dai: 'garment_aodai_01',
  ngu_than: 'garment_nguthan_01',
  ba_ba: 'garment_baba_01',
  nhat_binh: 'garment_nhatbinh_01',
  giao_linh: 'garment_giaolinh_nu_01',
  vien_linh: 'garment_vienlinh_nam_01',
  tu_than: 'garment_tuthan_01',
  thun_dong_son: 'garment_thun_dongson_nam_01',
  cuban_shirt: 'garment_cuban_shirt',
  so_mi_linen: 'garment_somi_linen_nam_01',
  blazer: 'garment_blazer_cropped',
  baby_tee: 'garment_baby_tee',
  corset: 'garment_corset_satin',
  tanktop: 'garment_tanktop_yem',
};

/**
 * Look up the verified static handbook entry for any FashionItem or item ID.
 */
export function getHandbookEntry(itemOrId?: FashionItem | string | null): HandbookEntry | undefined {
  if (!itemOrId) return undefined;
  const id = typeof itemOrId === 'string' ? itemOrId : itemOrId.id;
  if (id && HANDBOOK_ENTRIES[id]) {
    return HANDBOOK_ENTRIES[id];
  }
  if (typeof itemOrId !== 'string' && itemOrId.garmentType) {
    const mapped = GARMENT_TYPE_DEFAULT_ITEM_ID[itemOrId.garmentType];
    if (mapped && HANDBOOK_ENTRIES[mapped]) {
      return HANDBOOK_ENTRIES[mapped];
    }
  }
  return undefined;
}

export function getHandbookEntryByGarmentType(
  garmentType?: GarmentType | string | null
): HandbookEntry | undefined {
  if (!garmentType) return undefined;
  const mapped = GARMENT_TYPE_DEFAULT_ITEM_ID[garmentType as GarmentType];
  if (mapped && HANDBOOK_ENTRIES[mapped]) {
    return HANDBOOK_ENTRIES[mapped];
  }
  return HANDBOOK_ENTRIES[garmentType];
}

export function getAllHandbookEntries(): HandbookEntry[] {
  return Object.values(HANDBOOK_ENTRIES);
}

/**
 * Single verified short cultural fact used by Copilot, Evaluation Engine, and AI prompt grounding.
 */
export function getVerifiedCulturalFactFromHandbook(item?: FashionItem | null): string {
  if (!item) {
    return 'Chọn một món trang phục trong tủ đồ để xem thông tin văn hóa, đặc điểm nhận diện và nguồn tham khảo đã đối chiếu.';
  }
  const entry = getHandbookEntry(item);
  if (entry) {
    return entry.verifiedFactSummary;
  }
  return `${item.name}: ${item.description}`;
}

/**
 * Builds concise grounded cultural knowledge context for Gemini server routes
 * so AI responses never contradict verified handbook data or fabricate history.
 */
export function buildVerifiedHandbookPromptContext(items: Array<FashionItem | undefined>): string {
  const seen = new Set<string>();
  const lines: string[] = [];

  for (const item of items) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    const entry = getHandbookEntry(item);
    if (!entry) continue;
    const cls = CLASSIFICATION_META[entry.classification].label;
    lines.push(`- ${entry.itemName} [${cls}]: ${entry.verifiedFactSummary}`);
    if (entry.motifVsProductNote) {
      lines.push(`  (Tách bạch họa tiết & sản phẩm: ${entry.motifVsProductNote})`);
    }
  }

  if (lines.length === 0) return '';

  return `
=== KIẾN THỨC VĂN HÓA ĐÃ ĐỐI CHIẾU TỪ CẨM NANG NỘI BỘ ===
${lines.join('\n')}
NGUYÊN TẮC BẮT BUỘC:
- Không gán nguồn gốc lịch sử/truyền thống cho các món đồ thuộc nhóm [Trang phục hiện đại].
- Không gán danh hiệu UNESCO cho áo dài hay cổ phục không có công nhận trực tiếp (chỉ "Dân ca Quan họ Bắc Ninh" là di sản UNESCO 2009; "Tri thức may, mặc áo dài Huế", "Nghề sơn mài Tương Bình Hiệp", "Nghề cói Kim Sơn" là Di sản văn hóa phi vật thể cấp quốc gia).
- Với nhóm [Lấy cảm hứng từ di sản], luôn tách bạch nguồn gốc họa tiết cổ với sản phẩm thời trang hiện đại.
=========================================================`;
}

/**
 * Formats a concise readable multi-paragraph story strictly from static verified handbook data
 * (zero Gemini API call needed).
 */
export function formatStaticHandbookStory(itemOrId?: FashionItem | string | null): string {
  const entry = getHandbookEntry(itemOrId);
  if (!entry) {
    return 'Chưa có bài viết cẩm nang cho món đồ này trong danh mục hiện tại.';
  }
  const paragraphs: string[] = [entry.shortIntro];
  if (entry.originAndHistory) paragraphs.push(entry.originAndHistory);
  if (entry.motifVsProductNote) paragraphs.push(entry.motifVsProductNote);
  if (entry.culturalSignificance) paragraphs.push(entry.culturalSignificance);
  if (entry.usageContext.contemporary) {
    paragraphs.push(`Ứng dụng hiện nay: ${entry.usageContext.contemporary}`);
  }
  return paragraphs.join('\n\n');
}
