/**
 * Locket Gold — Remote Config Rewrite (IIFE + Factory Helpers + Data-Driven)
 */
(() => {
  "use strict";

  // ============================================================
  // 1. CẤU HÌNH CHUNG
  // ============================================================
  const TARGET_USER_AGENT = "Locket";
  const HEADER_UA_UPPER = "User-Agent";
  const HEADER_UA_LOWER = "user-agent";
  const KEY_STREAK_CONFIG = "streak_config";

  const NOTICE_TEXT = "Chúc mừng bạn! Vui lòng không bán hoặc chia sẻ cho người khác!";
  const POPUP_IMAGE_URL = "https://i.ibb.co/6cFwbQkZ/1793207893345-51238425216241447-1744175342587368869-364a1c7f2515c3737089ab5396e48341.png";
  const WIDGET_EVENT_IMAGE_URL = "https://i.ibb.co/gLYQ0XZt/adf1f84a-a828-4302-963e-715056861515-removebg-preview.png";
  const INSTAGRAM_URL = "https://www.instagram.com/hieuuu2907/";
  const TIKTOK_URL = "https://tiktok.com/@hieuu02092007";
  const CDN_SOURCE_HOST = "firebasestorage.googleapis.com";
  const CDN_TARGET_HOST = "cdn.locketcamera.com";

  const VIDEO_MAX_SECONDS = 45.0;
  const VIDEO_MAX_TEXT = String(VIDEO_MAX_SECONDS);
  const UPLOAD_MAX_BYTES = 104857600;
  const UPLOAD_MAX_TEXT = String(UPLOAD_MAX_BYTES);
  const VIDEO_BITRATE_MBPS = 0.6;
  const VIDEO_BITRATE_TEXT = String(VIDEO_BITRATE_MBPS);

  const POPUP_CONFIG = {
    tag: "LOCKET GOLD",
    tag_gradient: true,
    tag_style: "gold_gradient",
    title: "Lên Locket Gold rồi nha ✨",
    feature_set: [
      {
        title: "Gold thì free, còn cà phê thì chưa ☕💛",
        body: "Quét QR bên trên ủng hộ mình chút động lực duy trì nhé!",
        imageURL: POPUP_IMAGE_URL
      }
    ],
    primary_button_title: "Nhận luôn",
    campaign: "locket_gold_welcome_v3",
    start_at: "2007-09-02T00:00:00",
    end_at: "2099-12-31T23:59:59",
    use_local_time_zone: true
  };

  // ============================================================
  // 2. HÀM HỖ TRỢ (HELPERS)
  // ============================================================
  function readUserAgent(headers) {
    const safeHeaders = headers || {};
    return safeHeaders[HEADER_UA_UPPER] || safeHeaders[HEADER_UA_LOWER] || "";
  }

  function toEntryStrings(entryMap) {
    const result = {};
    const keys = Object.keys(entryMap);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = entryMap[key];
      result[key] = typeof value === "string" ? value : JSON.stringify(value);
    }
    return result;
  }

  function buildLocalCaption(id, captionType, extra = {}) {
    return {
      overlay_id: "caption:" + id,
      source: "local",
      caption: { type: captionType },
      ...extra
    };
  }

  function buildRemoteCaption(id, colors, text, textColor, extra = {}) {
    const caption = {
      background: { colors }
    };
    if (extra.icon !== undefined) {
      caption.icon = { data: extra.icon, type: "emoji" };
    }
    caption.max_lines = extra.maxLines !== undefined ? extra.maxLines : 1;
    caption.text = text;
    if (extra.localized !== undefined) {
      caption.localized_text = extra.localized;
    }
    caption.text_color = textColor;
    caption.type = extra.type || "static_content";

    const entry = {
      overlay_id: "caption:" + id,
      source: "remote"
    };
    if (extra.startHour !== undefined) {
      entry.daily_start_hour = extra.startHour;
    }
    if (extra.endHour !== undefined) {
      entry.daily_end_hour = extra.endHour;
    }
    entry.caption = caption;
    return entry;
  }

  function buildBadgeItem(threshold, extra = {}) {
    return { threshold, ...extra };
  }

  function patchStreakConfig(entries) {
    try {
      const streak = JSON.parse(entries[KEY_STREAK_CONFIG] || "{}");
      streak.minimum_recovery_count = 0;
      streak.minimum_display_count = 0;
      entries[KEY_STREAK_CONFIG] = JSON.stringify(streak);
    } catch (_) {
      // Giữ nguyên streak_config nếu dữ liệu JSON không hợp lệ
    }
  }

  // ============================================================
  // 3. DỮ LIỆU / RULE
  // ============================================================
  const FILTER_GROUPS = [
    { title: { en: "Goofy" }, filter_ids: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"] },
    { title: { en: "Looks" }, filter_ids: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces", "bye_brows"] },
    { title: { en: "Celebrate" }, filter_ids: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"] },
    { title: { en: "Cute" }, filter_ids: ["cutesy", "sticker_face", "flower_crown", "love_bug"] },
    { title: { en: "Costumes" }, filter_ids: ["wedding", "cowboy_cowgirl", "giraffe", "clown"] },
    { title: { en: "Holidays" }, filter_ids: ["easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun", "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"] }
  ];

  const PICKER_FILTERS = [
    "okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows",
    "bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns",
    "tatted", "mohawk", "braces", "slimed", "princess",
    "disco_lights", "cash_money", "happy_birthday", "cutesy", "sticker_face",
    "flower_crown", "love_bug", "wedding", "cowboy_cowgirl", "giraffe",
    "clown", "easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun",
    "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"
  ];

  const OVERLAY_SECTIONS = [
    {
      section: "🎨 General",
      items: [
      buildLocalCaption("standard", "standard"),
      buildLocalCaption("link", "link", {"overlay_type":"caption"}),
      buildLocalCaption("review", "review"),
      buildLocalCaption("music", "music"),
      buildLocalCaption("location", "location"),
      buildLocalCaption("weather", "weather"),
      buildLocalCaption("time", "time"),
      buildLocalCaption("streak", "streak"),
      buildLocalCaption("star_sign", "star_sign"),
      buildLocalCaption("poll", "poll"),
      buildLocalCaption("color_palette", "color_palette"),
      buildLocalCaption("live", "live"),
      buildLocalCaption("locket_count", "locket_count")
      ]
    },
    {
      section: "🎨 Tình yêu & Cơm chó 💕 (Bổ sung)",
      items: [
      buildRemoteCaption("em_nho_anhh", ["#FF6B81","#FF8E9E","#FFB3C6"], "em nhớ anhh", "#8C1938", {"icon":"🥺"}),
      buildRemoteCaption("nho_anh_phien", ["#F0B5CB","#F6D0DF","#DCCAF0"], "nhớ anh tới mức hơi phiền", "#70445A", {"icon":"🥺"}),
      buildRemoteCaption("i_love_you", ["#FF8FAB","#FFC2D1","#FFE5EC"], "i love you", "#8A304F", {"icon":"💗"}),
      buildRemoteCaption("yeu_cuc_dang", ["#F2B5C8","#F8D5D9","#F6E5D2"], "yêu cục dàng", "#754454", {"icon":"🎀"}),
      buildRemoteCaption("yeu_emmm", ["#F2AFC6","#F7C9D9","#E5CFF4"], "Yeu Emmm", "#70445C", {"icon":"💗"}),
      buildRemoteCaption("yeu_anhhh", ["#B8C9F2","#D5DDF8","#E8CFF0"], "Yeu Anhhh", "#414C72", {"icon":"🫶"}),
      buildRemoteCaption("baby_love", ["#FFB6C1","#FF69B4","#FF1493"], "Baby Love 💖", "#FFFFFFE6", {"icon":"🧸"}),
      buildRemoteCaption("cho_hun_mieng", ["#F3AFC7","#F8D0D8","#F4C9BB"], "cho hun miếng coi", "#754252", {"icon":"😘"}),
      buildRemoteCaption("me_anh_me_ngu", ["#C4C8EF","#DED3F4","#EBCDE4"], "mê anh hơn mê ngủ", "#4F4770", {"icon":"💤"}),
      buildRemoteCaption("be_be_can_do", ["#FF8FAB","#FFC2D1","#FFE5EC"], "em bé cần được dỗ", "#812D4A", {"icon":"🎀"}),
      buildRemoteCaption("iu_thi_noi", ["#FFD166","#FFE8A3","#FFF3D0"], "iu thì nói, đừng có ngại", "#704510", {"icon":"🤭"}),
      buildRemoteCaption("iu_hong_thi_bao", ["#FF6B6B","#FF9999","#FFD1C9"], "iu hong thì bảo", "#812626", {"icon":"🎀"}),
      buildRemoteCaption("anh_thuong_em", ["#A0C4FF","#BDE0FE","#DFF3FF"], "anh có thương em thiệt hong", "#23466F", {"icon":"🥹"}),
      buildRemoteCaption("yeu_em_nhiem_vu", ["#B7E4C7","#D8F3DC","#F0FFF1"], "yêu em là nhiệm vụ cả đời", "#24563A", {"icon":"🫡"}),
      buildRemoteCaption("crush_nhin", ["#CDB4DB","#E2CFEA","#F3E5F5"], "crush nhìn em một cái là xong", "#593B68", {"icon":"🫠"}),
      buildRemoteCaption("ngoai_le_cua_em", ["#80CBC4","#B2DFDB","#E0F2F1"], "anh là ngoại lệ của em", "#205953", {"icon":"🫶"}),
      buildRemoteCaption("minh_cuoi_nhau", ["#F0B8CD","#F7D4DF","#E7C9EF"], "hông ấy mình cưới nhau đi", "#70465B", {"icon":"💍"}),
      buildRemoteCaption("tuong_love_hoa_ra_lop", ["#C9184A","#FF4D6D","#FFB3C6"], "Tưởng love hoá ra lốp", "#64152F", {"icon":"❤️‍🩹"})
      ]
    },
    {
      section: "🎨 Holiday Caption",
      items: [
      buildRemoteCaption("halloween_2026", ["#150804","#C8540D"], "Halloween", "#FFB182", {"icon":"🎃","localized":{"en":"Halloween","vn":"Halloween"}}),
      buildRemoteCaption("autumn_2026", ["#FFE0A0","#F6A53A"], "Xin chào Mùa Thu", "#FFFFFF", {"icon":"🍂","localized":{"en":"Xin chào Mùa Thu","vn":"Xin chào Mùa Thu"}}),
      buildRemoteCaption("christmas_eve_2026", ["#2FA85F","#176B3A"], "Giáng sinh an lành", "#FFFFFF", {"icon":"🕯️","localized":{"en":"Giáng sinh an lành","vn":"Giáng sinh an lành"}}),
      buildRemoteCaption("christmas_day_2026", ["#E53935","#A81818"], "Giáng sinh an lành", "#FFFFFF", {"icon":"🎄","localized":{"en":"Giáng sinh an lành","vn":"Giáng sinh an lành"}}),
      buildRemoteCaption("new_years_eve_2026", ["#FFC64B","#FFEDBF"], "Xin chào 2027!", "#643F00", {"icon":"🥂","localized":{"en":"Xin chào 2027!","vn":"Xin chào 2027!"}}),
      buildRemoteCaption("new_years_day_2027", ["#3B00EC","#823FFF"], "Xin chào 2027!", "#FFFFFF", {"icon":"💫","localized":{"en":"Xin chào 2027!","vn":"Xin chào 2027!"}}),
      buildRemoteCaption("new_years_day_2027_alternate", ["#FF0062","#FF783F"], "2027", "#FFFFFF")
      ]
    },
    {
      section: "🎨 Decorative by Locket",
      items: [
      buildRemoteCaption("toi_nho_em", ["#FFFFFF","#6D9EEB"], "보고 싶어 🥺", "#000000E6"),
      buildRemoteCaption("party_time", ["#5EFFF5","#FCFF57"], "Party Time!", "#000000E6", {"icon":"🪩"}),
      buildRemoteCaption("good_morning", ["#EF7402","#EABF0F"], "Good morning", "#FFFFFFE5", {"icon":"☀️","startHour":5,"endHour":10}),
      buildRemoteCaption("goodnight", ["#370C6F","#575CD4"], "Goodnight", "#FFFFFFE6", {"icon":"🌙","startHour":19.5,"endHour":24}),
      buildRemoteCaption("ootd", ["#FFFFFF","#DBDBDB"], "OOTD", "#101010E6", {"icon":"🕶"}),
      buildRemoteCaption("miss_you", ["#EC0C00","#FF493F"], "Miss you", "#FFFFFFDB", {"icon":"🥰"})
      ]
    },
    {
      section: "🎨 Độc lạ & Cá nhân",
      items: [
      buildRemoteCaption("dth2927", ["#B8E7FF","#A8F5D0","#DCCBFF"], "⚡ dth2927", "#183153"),
      buildRemoteCaption("feeling_cute", ["#F8BBD0","#E91E63"], "Feeling Cute", "#FFFFFFE5", {"icon":"🌷","localized":{"en":"Feeling Cute","vn":"Cảm thấy dthw"}}),
      buildRemoteCaption("cu", ["#FFD6A5","#FFF1A8","#FFC4D6"], "Cu 🐎", "#633B24"),
      buildRemoteCaption("tuat", ["#2C1A0E","#5D4037","#D7A86E"], "Tuất", "#FFFFFFE6", {"icon":"🐕"}),
      buildRemoteCaption("wedding_time", ["#FFE4E1","#E73C7E"], "Wedding Time!", "#FFFFFFE6", {"icon":"💍","localized":{"en":"Wedding Time!","vn":"Đám cưới nè!"}}),
      buildRemoteCaption("cam_thay_hanh_phuc", ["#EC407A","#F8BBD0"], "Cảm thấy hạnh phúc", "#FFFFFFE6", {"icon":"🇻🇳","localized":{"en":"Feeling Happy","vn":"Cảm thấy hạnh phúc"}}),
      buildRemoteCaption("coffee_time", ["#4E342E","#8D6E63"], "Coffee Time!", "#FFFFFFE6", {"icon":"☕","localized":{"en":"Coffee Time!","vn":"Giờ uống cà phê!"}}),
      buildRemoteCaption("snake_vibes", ["#2E7D32","#66BB6A"], "Snake Vibes", "#FFFFFFE6", {"icon":"🐍","localized":{"en":"Snake Vibes","vn":"Chất rắn"}}),
      buildRemoteCaption("mixue_time", ["#FFF9C4","#F8BBD0"], "Mixue Time!", "#000000E6", {"icon":"🍦","localized":{"en":"Mixue Time!","vn":"Giờ Mixue!"}}),
      buildRemoteCaption("locket_time", ["#ECEFF1","#B3E5FC"], "Locket Time!", "#000000E6", {"icon":"📷"}),
      buildRemoteCaption("cinema_time", ["#1A237E","#455A64"], "Cinema Time!", "#FFFFFFE6", {"icon":"🎬"}),
      buildRemoteCaption("dating_time", ["#E91E63","#F44336"], "Dating Time!", "#FFFFFFE6", {"icon":"💕"}),
      buildRemoteCaption("graduation_day", ["#1A237E","#283593"], "Happy Graduation Day!", "#FFFFFFE6", {"icon":"🎓","localized":{"en":"Happy Graduation Day!","vn":"Chúc mừng tốt nghiệp!"}}),
      buildRemoteCaption("shopping_time", ["#B3E5FC","#FFFFFF"], "Shopping Time!", "#000000E6", {"icon":"🛍️","localized":{"en":"Shopping Time!","vn":"Giờ mua sắm!"}}),
      buildRemoteCaption("dinner_time", ["#FFCCBC","#FF8A80"], "Dinner Time!", "#FFFFFFE6", {"icon":"🍽️","localized":{"en":"Dinner Time!","vn":"Giờ ăn tối!"}}),
      buildRemoteCaption("chilling_time", ["#E1BEE7","#F8BBD0"], "Chilling Time!", "#FFFFFFE6", {"icon":"🌴","localized":{"en":"Chilling Time!","vn":"Giờ thư giãn!"}})
      ]
    },
    {
      section: "🎨 Độc lạ đời sống",
      items: [
      buildRemoteCaption("xin_vinh_biet_cu", ["#232526","#414345"], "Xin vĩnh biệt cụ", "#FFFFFFE6", {"icon":"🕯️"}),
      buildRemoteCaption("chay_ngay_di", ["#D31027","#EA384D"], "Chạy ngay đi", "#FFFFFFE6", {"icon":"🏃💨"}),
      buildRemoteCaption("luc_nao_co_tien_thi_moi_di_a", ["#0F2027","#203A43","#2C5364"], "Lúc nào có tiền thì mới đi á", "#FFFFFFE6", {"icon":"💸"}),
      buildRemoteCaption("cu_tu_tu_khoai_se_nhu", ["#56AB2F","#A8E063"], "Cứ từ từ khoai sẽ nhừ", "#000000E6", {"icon":"🥔"}),
      buildRemoteCaption("kiem_tra_nhan_pham", ["#654EA3","#EAAFC8"], "Kiểm tra nhân phẩm", "#FFFFFFE6", {"icon":"🎲"}),
      buildRemoteCaption("doc_so_tai_khoan", ["#1E90FF","#00D4FF"], "đọc số tài khoản", "#FFFFFFE6", {"icon":"💳"}),
      buildRemoteCaption("ai_so_thi_di_ve", ["#B71C1C","#FF5722"], "ai sợ thì đi về", "#FFFFFFE6", {"icon":"🏃"}),
      buildRemoteCaption("con_cai_nit", ["#D7CCC8","#8D6E63"], "còn cái nịt", "#FFFFFFE6", {"icon":"🧶"}),
      buildRemoteCaption("canh_bao_co_hat", ["#9C27B0","#E91E63"], "cảnh báo có hát", "#FFFFFFE6", {"icon":"🎤"}),
      buildRemoteCaption("than_chua_ma_don", ["#607D8B","#37474F"], "Thân chưa mà dỡn", "#FFFFFFE6", {"icon":"😔"}),
      buildRemoteCaption("ai_muon", ["#E91E63","#F44336"], "Ai mượn?", "#FFFFFFE6", {"icon":"🤔"}),
      buildRemoteCaption("hay_ra_de_qua_a", ["#FFF59D","#80DEEA"], "Hay ra dẻ quá à!", "#000000E6", {"icon":"🥺"}),
      buildRemoteCaption("giam_suc_manh_con_tuong", ["#4CAF50","#00BCD4"], "Giảm sức mạnh con tướng", "#FFFFFFE6", {"icon":"🎮"}),
      buildRemoteCaption("mac_co_qua_hai_oi", ["#FFB74D","#F8BBD0"], "Mắc cỡ quá hai ơi", "#FFFFFFE6", {"icon":"😭"}),
      buildRemoteCaption("minh_la_lop", ["#263238","#455A64"], "Mình là lốp", "#FFFFFFE6", {"icon":"🛞"}),
      buildRemoteCaption("dep_trai_co_gi_sai", ["#FF5722","#FFC107"], "Đẹp trai có gì sai", "#000000E6", {"icon":"😎"}),
      buildRemoteCaption("mong_ton_hoa_sen", ["#D8B4E2","#F8BBD0"], "Mong tôn hoa sen thấy cảnh này", "#FFFFFFE6", {"icon":"🪷"}),
      buildRemoteCaption("dam_nhau_khong", ["#E53935","#FF7043"], "đấm nhau không", "#FFFFFFE6", {"icon":"🥊"}),
      buildRemoteCaption("sieu_cap_ba_khi", ["#EC407A","#F44336"], "siêu cấp bá khí", "#FFFFFFE6", {"icon":"🐉"}),
      buildRemoteCaption("du_an_ma", ["#263238","#455A64"], "dự án ma", "#FFFFFFE6", {"icon":"👻"}),
      buildRemoteCaption("doi_roi", ["#FF5F6D","#FFC371"], "Dỗi rồi", "#FFFFFF", {"icon":"😤"}),
      buildRemoteCaption("dang_ban_tuong_tu", ["#1A2980","#26D0CE"], "Đang bận tương tư", "#FFFFFF", {"icon":"💭"}),
      buildRemoteCaption("mo_hon_nhung_tam_hien", ["#FFB75E","#ED8F03"], "Mỏ hỗn nhưng tâm hiền", "#FFFFFF", {"icon":"🐤"}),
      buildRemoteCaption("muon_duoc_om", ["#FF9A9E","#FECFEF"], "Muốn được ôm", "#FFFFFF", {"icon":"🫂"})
      ]
    },
    {
      section: "🎨 Trend TikTok (36 Caption)",
      items: [
      buildRemoteCaption("hoi_chieu_troi_mua", ["#546E7A","#263238"], "Hồi chiều trời mưa...", "#FFFFFFE6", {"icon":"🌧️"}),
      buildRemoteCaption("con_vien_la_lan", ["#12C2E9","#F64F59"], "côn viên lá làn", "#FFFFFFE6", {"icon":"🍂"}),
      buildRemoteCaption("gian_dang_iu_hong", ["#3E2723","#6D4C41","#A1887F"], "Gián đáng iu hong", "#FFFFFFE6", {"icon":"🪳"}),
      buildRemoteCaption("nau_xoi", ["#7B1FA2","#E91E63","#FFB74D"], "Nấu xói", "#FFFFFFE6", {"icon":"🙀"}),
      buildRemoteCaption("co_tien_lam_phien_thien_ha", ["#0F0C29","#302B63","#F7971E","#FFD200"], "Có tiền làm phiền thiên hạ", "#FFFFFFE6", {"icon":"💰"}),
      buildRemoteCaption("nguoi_im_lang_gap_nguoi_hay_noi", ["#232526","#414345","#6C7A89","#B0BEC5"], "Người im lặng gặp người hay nói", "#FFFFFFE6", {"icon":"🤐"}),
      buildRemoteCaption("roi_let_luon", ["#FF9A9E","#FECFEF","#FBC2EB","#A6C1EE"], "rồi lét luôn", "#000000E6", {"icon":"💅"}),
      buildRemoteCaption("roi_gay_luon", ["#FF6EC7","#7873F5","#4ADEDE","#FFE66D"], "rồi gay luôn", "#FFFFFFE6", {"icon":"🌈"}),
      buildRemoteCaption("tuyet_doi_khong_nghe", ["#FF416C","#FF4B2B"], "Tuyệt đối không nghe", "#FFFFFFE6", {"icon":"🙉"}),
      buildRemoteCaption("cha_nay_tu_luyen_ghe", ["#FFDEE9","#B5FFFC","#FAD0C4","#FFD1FF"], "Cha này tự luyến ghê", "#000000E6", {"icon":"🪞"}),
      buildRemoteCaption("co_bien_co_bien", ["#FF512F","#F09819","#FFD200"], "Có biến có biến", "#FFFFFFE6", {"icon":"🚨"}),
      buildRemoteCaption("hong_drama", ["#8A2387","#E94057","#F27121"], "Hóng drama", "#FFFFFFE6", {"icon":"🍿"}),
      buildRemoteCaption("cuoi_vcl_m_oi", ["#F7971E","#FFD200","#FFEE58"], "Cười vcl m oi", "#000000E6", {"icon":"😂"}),
      buildRemoteCaption("vl_m_oi", ["#1F1C2C","#928DAB","#C9D6FF"], "vl m ơi?", "#FFFFFFE6", {"icon":"😳"}),
      buildRemoteCaption("noi_het_bi_mat_thi_co_yeu_hong", ["#EE9CA7","#FFDDE1","#C6FFDD","#FBD786"], "Nói hết bị mật thì có yêu hong", "#000000E6", {"icon":"🤫"}),
      buildRemoteCaption("flex_den_hoi_tho_cuoi", ["#F7971E","#FFD200"], "Flex đến hơi thở cuối", "#000000E6", {"icon":"💎"}),
      buildRemoteCaption("overthinking_vai_chuong", ["#2C3E50","#4CA1AF"], "Overthinking vai chưởng", "#FFFFFFE6", {"icon":"🤯"}),
      buildRemoteCaption("chan_bo_may_di", ["#870000","#190A05"], "Chan bố mày đi", "#FFFFFF", {"icon":"🙄"}),
      buildRemoteCaption("oach_xa_lach", ["#11998E","#38EF7D"], "oách xà lách", "#FFFFFF", {"icon":"🥬"}),
      buildRemoteCaption("lai_phai_lo", ["#FBD3E9","#BB377D","#6A0572"], "lại phải lọ", "#FFFFFFE6", {"icon":"💔"}),
      buildRemoteCaption("ua_alo_1", ["#8E2DE2","#4A00E0"], "Ủa alo", "#FFFFFF", {"icon":"📞"}),
      buildRemoteCaption("ke_chuyen_nghe_choi", ["#8A2387","#E94057"], "Kể chuyện nghe chơi", "#FFFFFFE6", {"icon":"🍿"}),
      buildRemoteCaption("hom_nay_toi_buon", ["#141E30","#243B55"], "hôm nay tôi buồn", "#FFFFFF", {"icon":"🥀"}),
      buildRemoteCaption("xinh_dep_tuyet_voi", ["#FC5C7D","#6A82FB"], "Xinh đẹp tuyệt vời", "#FFFFFFE6", {"icon":"💅"}),
      buildRemoteCaption("tram_cam_nhe", ["#1F1C2C","#928DAB"], "Trầm cảm nhẹ", "#FFFFFFE6", {"icon":"🫠"}),
      buildRemoteCaption("chua_du_wow", ["#FF5349","#EB0C00"], "Chưa đủ wow", "#FFFFFFE6", {"icon":"⭐"}),
      buildRemoteCaption("boc_trung_sit_rit", ["#9C27B0","#7B1FA2"], "Bóc trúng sít rịt", "#FFFFFFE6", {"icon":"🎁"}),
      buildRemoteCaption("hen_lam_moi_xui_duoc_vay_a", ["#00BCD4","#0097A7"], "Hên lắm mới xui được vậy á", "#FFFFFFE6", {"icon":"😅"}),
      buildRemoteCaption("ra_duong_ne_moi_anh", ["#2196F3","#1976D2"], "Ra đường nể mỗi anh", "#FFFFFFE6", {"icon":"👤"}),
      buildRemoteCaption("cung_cung_di", ["#FFC107","#FFA000"], "Cũng cứng đi", "#FFFFFFE6", {"icon":"🚀"}),
      buildRemoteCaption("tuyet_doi_dien_anh", ["#455A64","#263238"], "Tuyệt đối điện ảnh", "#FFFFFFE6", {"icon":"📷"}),
      buildRemoteCaption("du_ba_khi_chua", ["#FF5722","#E64A19"], "Đủ bá khí chưa", "#FFFFFFE6", {"icon":"⚡"}),
      buildRemoteCaption("ua_alo_2", ["#9C27B0","#7B1FA2"], "Ủa alo?", "#FFFFFFE6", {"icon":"❓"}),
      buildRemoteCaption("cai_gi_vay_troi", ["#F44336","#D32F2F"], "Cái gì vậy trời", "#FFFFFFE6", {"icon":"❗"}),
      buildRemoteCaption("nay_la_het_cuu", ["#607D8B","#455A64"], "Này là hết cứu", "#FFFFFFE6", {"icon":"❌"}),
      buildRemoteCaption("qua_la_dien_anh", ["#26A69A","#00897B"], "Quá là điện ảnh", "#FFFFFFE6", {"icon":"📷"})
      ]
    },
    {
      section: "🎨 Gen Z Life 🩻",
      items: [
      buildRemoteCaption("hao_han", ["#114357","#F29492"], "Hảo hán", "#FFFFFF", {"icon":"🗡️"}),
      buildRemoteCaption("cam_lanh", ["#2193B0","#6DD5ED"], "Cảm lạnh", "#FFFFFF", {"icon":"🤧"}),
      buildRemoteCaption("bat_luc", ["#2C3E50","#3498DB"], "Bất lực", "#FFFFFF", {"icon":"🏳️"}),
      buildRemoteCaption("xin_lui_duoc_chua", ["#F6D365","#FDA085"], "Xin lũi được chưa", "#000000", {"icon":"🥺"}),
      buildRemoteCaption("rot_nuoc_mat", ["#1CB5E0","#000046"], "Rớt nước mắt", "#FFFFFF", {"icon":"😭"}),
      buildRemoteCaption("guc_nga", ["#3A1C71","#D76D77"], "Gục ngã", "#FFFFFF", {"icon":"📉"}),
      buildRemoteCaption("tien_dinh", ["#C33764","#1D2671"], "Tiền đình", "#FFFFFF", {"icon":"🌪️"}),
      buildRemoteCaption("che_manh", ["#FF4E50","#F9D423"], "Chê mạnh", "#FFFFFF", {"icon":"👎"}),
      buildRemoteCaption("xinh_gai_an_phim_1", ["#F77062","#FE5196"], "Xinh gái ấn phím 1", "#FFFFFF", {"icon":"💅"}),
      buildRemoteCaption("di_lam_vi_dam_me", ["#FDC830","#F37335"], "Đi làm vì đam mê", "#FFFFFF", {"icon":"🤡"})
      ]
    },
    {
      section: "🎨 Meme vui nhộn",
      items: [
      buildRemoteCaption("cuoi_xiu", ["#FFEB3B","#FF9800"], "Cười xỉu", "#000000E6", {"icon":"😎"}),
      buildRemoteCaption("toang_that_roi", ["#F44336","#B71C1C"], "Toang thật rồi", "#FFFFFFE6", {"icon":"🐉"}),
      buildRemoteCaption("toi_roi_toi_roi", ["#673AB7","#512DA8"], "Tới rồi tới rồi", "#FFFFFFE6", {"icon":"❗"}),
      buildRemoteCaption("khong_the_tin_noi", ["#00BCD4","#0097A7"], "Không thể tin nổi", "#FFFFFFE6", {"icon":"❓"})
      ]
    },
    {
      section: "🎨 Đời sống",
      items: [
      buildRemoteCaption("ngay_moi_vui_ve", ["#4CAF50","#2E7D32"], "Ngày mới vui vẻ", "#FFFFFFE6", {"icon":"☀️"}),
      buildRemoteCaption("ngu_ngon", ["#3F51B5","#1A237E"], "Ngủ ngon", "#FFFFFFE6", {"icon":"🌙"}),
      buildRemoteCaption("an_com_chua", ["#FF9800","#F57C00"], "Ăn cơm chưa?", "#FFFFFFE6", {"icon":"🍽️"}),
      buildRemoteCaption("di_choi_khong", ["#E91E63","#C2185B"], "Đi chơi không?", "#FFFFFFE6", {"icon":"✈️"})
      ]
    },
    {
      section: "🎨 Gen Z Slay",
      items: [
      buildRemoteCaption("tinh_hoa_hoi_tu", ["#FFD700","#FF8C00"], "Tinh hoa hội tụ", "#000000E6", {"icon":"✨"}),
      buildRemoteCaption("phu_tinh_khong_phu_ban", ["#8E2DE2","#4A00E0"], "Phụ tình không phụ bản", "#FFFFFFE6", {"icon":"🕶️"}),
      buildRemoteCaption("ngoan_xinh_yeu", ["#FFAFBD","#FFC3A0"], "Ngoan xinh yêu của ai?", "#000000E6", {"icon":"🌸"}),
      buildRemoteCaption("nhin_la_biet_uy_tin", ["#2980B9","#2C3E50"], "Nhìn là biết uy tín", "#FFFFFFE6", {"icon":"👌"})
      ]
    },
    {
      section: "🎨 Bất ổn & Khó đỡ",
      items: [
      buildRemoteCaption("luon_vui_tuoi", ["#00F2FE","#4FACFE"], "Luôn vui tươi", "#FFFFFFE6", {"icon":"🤡"}),
      buildRemoteCaption("bat_on_that_su", ["#636363","#A2AB58"], "Bất ổn thật sự", "#FFFFFFE6", {"icon":"🫠"}),
      buildRemoteCaption("khong_cam_xuc", ["#434343","#000000"], "Không cảm xúc", "#FFFFFFE6", {"icon":"🗿"}),
      buildRemoteCaption("phu_huynh_dung_xem", ["#FF0844","#FFB199"], "Phụ huynh đừng xem", "#FFFFFFE6", {"icon":"🙈"})
      ]
    },
    {
      section: "🎨 Check VAR & Hóng hớt",
      items: [
      buildRemoteCaption("check_var", ["#11998E","#38EF7D"], "Check VAR liền", "#FFFFFFE6", {"icon":"📺"}),
      buildRemoteCaption("qua_nhieu_su_de_thuong", ["#F38181","#FCE38A"], "Quá nhiều sự dễ thương", "#000000E6", {"icon":"🎀"}),
      buildRemoteCaption("mac_bay_tinh_yeu", ["#EE9CA7","#FFDDE1"], "Mắc bẫy tình yêu", "#000000E6", {"icon":"💘"}),
      buildRemoteCaption("song_gio_phu_doi_trai", ["#3A1C71","#D76D77"], "Sóng gió phủ đời trai", "#FFFFFFE6", {"icon":"🌪️"})
      ]
    },
    {
      section: "🎨 Góc Deadline & Đi Làm",
      items: [
      buildRemoteCaption("deadline_ruot", ["#ED213A","#93291E"], "Deadline dí tụt quần", "#FFFFFFE6", {"icon":"🔥"}),
      buildRemoteCaption("ca_o_ran_doc", ["#0F2027","#1B5E20","#66BB6A"], "Cả ổ rắn độc", "#FFFFFFE6", {"icon":"🐍"}),
      buildRemoteCaption("tien_dau_ma_tieu", ["#11998E","#38EF7D"], "Tiền đâu mà tiêu", "#FFFFFFE6", {"icon":"💸"}),
      buildRemoteCaption("nghien_cuu_khoa_hoc", ["#0F2027","#2C5364"], "Cần nạp cafein gấp", "#FFFFFFE6", {"icon":"☕"})
      ]
    }
  ];

  const PRE_STREAK_DATA = {
    // Tính năng chính
    feature_gates: {
      app_icon_picker: "enabled",
      camera_roll: "enabled",
      camera_theme: "enabled",
      camera_styles: "enabled",
      camera_styles_enabled: "enabled",
      camera_viewfinder_controls: "enabled",
      locket_views: "enabled",
      long_captions: "enabled",
      longer_video: "enabled",
      unlimited_friends: "enabled",
      priority_support: "enabled",
      profile_badge: "enabled",
      remove_ads: "enabled",
      video: "enabled",
      custom_widget_frames: "enabled",
      streak_recovery: "enabled"
    },
    feature_gates_override: {
      camera_styles: true,
      cameraStyles: true,
      camera_viewfinder_controls: true,
      cameraViewfinderControls: true
    },
    camera_styles_enabled: "true",
    camera_style_entry: "true",
    camera_style_library: "true",
    camera_viewfinder_controls: "true",
    camera_style_lofi: "true",
    camera_style_cybershot_w80: "true",
    camera_style_digicam: "true",
    camera_style_fisheye: "true",
    camera_style_funsaver: "true",
    camera_style_instax_mini_12: "true",
    camera_style_laptop: "true",
    camera_style_leica_m6: "true",
    camera_style_polaroid_600: "true",
    camera_style_quicksnap: "true",
    camera_style_ricoh_gr_iii: "true",
    camera_style_super_8: "true",
    camera_style_vhs: "true",
    upsell_features: {
      app_icon_picker: true,
      camera_roll: true,
      camera_theme: true,
      locket_views: true,
      remove_ads: true,
      custom_widget_frames: true
    },
    paywall_presentation_config: {
      uid: "paywall_testflight",
      onboarding: false,
      after_sent_moment: false,
      on_foreground: false,
      interval: 2592000,
      profile_banner: true
    },
    feature_discovery_popup_config: POPUP_CONFIG,
    android_subscribe_gold_button_enabled: "false",
    profile_badge_visible: "true",
    lunar_new_year_app_icon_enabled: "true",
    settings_instagram_url: INSTAGRAM_URL,
    settings_tiktok_url: TIKTOK_URL,

    // Chặn quảng cáo & Sentry
    history_ads_mode: "off",
    history_ads_prefetch_count: "0",
    history_ads_prefetch_immediate: "false",
    history_ads_prefetch_reroute: "false",
    history_ads_dynamic_insertion: "false",
    history_ads_refresh_prefetch_on_foreground: "false",
    history_ads_floor_price: "0",
    history_ads_floor_price_att: "0",
    history_ad_log_displayed_on_background: "false",
    history_ads_debug_menu: "false",
    sentry_sample_rate: "0",
    sentry_network_tracing: "false",
    sentry_performance_tracking: "false",
    sentry_trace_sample_rate: "0",
    sentry_profiles_sample_rate: "0",

    // Camera, video (45s / 0.6Mbps) & upload (100MB)
    camera: {
      gold_max_duration: VIDEO_MAX_SECONDS,
      goldMaxDuration: VIDEO_MAX_SECONDS,
      max_duration: VIDEO_MAX_SECONDS,
      maxDuration: VIDEO_MAX_SECONDS,
      ultra_wide: true,
      ultraWide: true,
      volume_button: true,
      volumeButton: true,
      flash_button: true,
      telephoto: true,
      srgb: true,
      lanczos: true,
      quality_mbps: VIDEO_BITRATE_MBPS,
      qualityMbps: VIDEO_BITRATE_MBPS
    },
    camera_roll: {
      gold_max_duration: VIDEO_MAX_SECONDS,
      goldMaxDuration: VIDEO_MAX_SECONDS,
      video_max_duration: VIDEO_MAX_SECONDS,
      videoMaxDuration: VIDEO_MAX_SECONDS,
      max_duration: VIDEO_MAX_SECONDS,
      maxDuration: VIDEO_MAX_SECONDS,
      trim_max_duration: VIDEO_MAX_SECONDS,
      trimMaxDuration: VIDEO_MAX_SECONDS,
      camera_roll_max_duration: VIDEO_MAX_SECONDS,
      camera_roll_video_max_duration: VIDEO_MAX_SECONDS,
      max_file_size: UPLOAD_MAX_BYTES,
      max_upload_bytes: UPLOAD_MAX_BYTES,
      max_size_bytes: UPLOAD_MAX_BYTES,
      quality_mbps: VIDEO_BITRATE_MBPS,
      qualityMbps: VIDEO_BITRATE_MBPS,
      flash_button: true
    },
    live_photos: {
      capture: true,
      video: true,
      viewing: true,
      catch_up: true,
      widget_looping_mode: "never"
    },
    camera_filter_config: {
      allows_custom_filters: true,
      show_filter_button: true,
      sheet_enabled: true,
      open_sheet_immediately: true,
      sheet_filters: FILTER_GROUPS,
      picker_filters: PICKER_FILTERS
    },
    camera_roll_preview_enabled: "true",
    camera_roll_video_enabled: "true",
    camera_roll_video_upload_enabled: "true",
    internal_camera_roll_video_upload_enabled: "true",
    longer_camera_roll_videos_enabled: "true",
    camera_roll_video_max_duration: VIDEO_MAX_TEXT,
    camera_roll_max_duration: VIDEO_MAX_TEXT,
    camera_roll_duration: VIDEO_MAX_TEXT,
    max_video_duration: VIDEO_MAX_TEXT,
    video_max_duration: VIDEO_MAX_TEXT,
    video_trim_max_duration: VIDEO_MAX_TEXT,
    trim_max_duration: VIDEO_MAX_TEXT,
    gold_max_duration: VIDEO_MAX_TEXT,
    goldMaxDuration: VIDEO_MAX_TEXT,
    max_file_size: UPLOAD_MAX_TEXT,
    max_upload_bytes: UPLOAD_MAX_TEXT,
    video_quality_mbps: VIDEO_BITRATE_TEXT,
    video_sound_enabled: "true",
    microphone_enabled: "true",
    camera_microphone_enabled: "true",
    audio_session_deactivation_enabled: "true",
    zoom_enabled: "true",
    upload_main: "false",
    upload_main_image_quality: "1.0",
    upload_main_image_size: "1440",
    upload_thumbnail_image_quality: "1.0",
    upload_thumbnail_image_size: "1020",

    // Bạn bè & giới hạn
    max_friends_count: "999999",
    friend_limit_mode: "0",
    soft_friend_limit_threshold_count: "999999",
    show_friend_limit_on_cam: "false",
    signup_max_friends_count: "999999",
    celebrity_inbox_limit: "999999",
    celebrity_inbox_enabled: "true",
    celebrity_vip_qr_redemption_enabled: "true",
    friend_limit_geo_override: { experiments: {}, area_code_overrides: {} },
    friends_sheet_locket_count_config: {
      items: [
        buildBadgeItem(0, { icon_name: "heart" }),
        buildBadgeItem(1, { icon_name: "heart.fill" }),
        buildBadgeItem(10, { emoji: "🤍" }),
        buildBadgeItem(100, { emoji: "💛" }),
        buildBadgeItem(500, { emoji: "❤️‍🔥" }),
        buildBadgeItem(1000, { emoji: "🌟🫶🌟" }),
        buildBadgeItem(2000, { emoji: "✨💟✨" }),
        buildBadgeItem(5000, { emoji: "⚡️😵‍💫⚡" }),
        buildBadgeItem(10000, { emoji: "✨⚡️😱⚡✨" })
      ]
    },
    friend_locket_count_config: {
      items: [
        buildBadgeItem(0, { icon_name: "heart" }),
        buildBadgeItem(1, { icon_name: "heart.fill" }),
        buildBadgeItem(10, { emoji: "🤍" }),
        buildBadgeItem(100, { emoji: "💛" }),
        buildBadgeItem(500, { emoji: "❤️‍🔥" }),
        buildBadgeItem(1000, { emoji: "✨💗✨" }),
        buildBadgeItem(2000, { emoji: "✨️⭐️✨" }),
        buildBadgeItem(5000, { emoji: "✨💎✨" }),
        buildBadgeItem(10000, { emoji: "✨🔐💛✨" })
      ]
    },
    new_friends_monitoring_enabled: "true",
    improved_friend_suggestions: "true",
    show_friend_suggestions_by_default: "true",
    emoji_friend_suggestions: "true",
    prompt_contact_permissions_on_search: "true",
    populate_phone_numbers_from_suggest_friends: "true",
    hide_friends_enabled: "true",
    hide_invite_links: "false",
    hide_skip_contacts: "true",
    show_all_contacts: "true",
    show_invite_suggestions: "true",
    show_no_friends_bottom_sheet: "false",
    signup_allow_skip_add_friends: "true",
    signup_custom_profile_picture: "true",
    user_data_export_enabled: "true",
    username_suggestions_enabled: "true"
  };

  const POST_STREAK_DATA = {
    // Moments, chat & rollcall
    moment_views_enabled: "true",
    moment_views_v2: "true",
    record_moment_views: "true",
    notify_moment_views: "true",
    get_moment_views_as_cloud_function: "true",
    moment_reactions_v2: "true",
    chat_reactions_enabled: "true",
    conversation_reactions: "true",
    typing_indicators_enabled: "true",
    unsend_message_enabled: "true",
    reply_prototype_enabled: "true",
    messages_integration: "true",
    conversations_enabled: "true",
    fetch_moments_in_conversation: "true",
    hide_chat_button: "false",
    groups_enabled: "true",
    group_contact_invites_enabled: "true",
    groups_onboarding_accept_invite_preview_enabled: "true",
    chat_hyperlink_enabled_mode: "always_enabled",
    conversation_drafts_enabled: "true",
    send_to_self_only_mode: "always_enabled",
    time_travel_rewind_v2_enabled: "true",
    calendar_delete_moment_enabled: "true",
    calendar_rewind_enabled: "false",
    locket_yearbook_story_sharing_encouraged: "true",
    rollcall_enabled: "true",
    rollcall_comment_actions: "true",
    rollcall_profile_button: "true",
    rollcall_prompt_export_after_share: "true",
    rollcall_confirm_skip_tagging: "false",
    rollcall_tap_to_tag_enabled: "false",

    // Widget, khung hoàng gia & journal
    widget_frame_event_max_images: "10",
    android_widget_frame_event_enabled: "true",
    widget_badge_enabled: "true",
    widget_badge_v2: "true",
    widget_stale_state_enabled: "false",
    widget_last_sent_indicator: "false",
    widget_sync_token_reload_mode: "clearTokenNever",
    widget_frame_event: {
      uid: "midautumn_2026",
      url: WIDGET_EVENT_IMAGE_URL,
      use_local_time_zone: true,
      placement: "below",
      start_at: "2020-01-01T00:00:00",
      end_at: "2099-12-31T23:59:59"
    },
    custom_widget_frames: "enabled",
    custom_widget_frames_enabled: "true",
    widget_frames_config: {
      enabled: true,
      allow_custom_frames: true,
      unlock_all_styles: true,
      default_style: "royal_gold_vip",
      styles: [
        {
          id: "royal_gold_vip",
          name: "👑 VIP Royal Gold",
          border_style: "ornate_gold",
          crown_badge: true,
          badge_text: "VIP",
          corner_radius: 28.0,
          glow_effect: true,
          glow_color: "#FFD700",
          overlay_asset: "royal_crown_frame"
        }
      ]
    },
    widget_frame_styles: ["royal_gold_vip", "gold_luxury", "classic"],
    seasonal_frames_config: {
      enabled: true,
      auto_rotate: false,
      override_default: true,
      current_season_theme: "royal_gold_vip"
    },
    live_activity_onboarding: "true",
    live_activity_onboarding_variant: "friending",
    register_live_activity_push_to_start_token: "true",
    live_activity_remove_stale_start_token: "true",
    notification_preferences_live_activities: "true",
    notification_preferences: "true",
    notification_reply_body_visible: "true",
    prompt_notification_permissions_after_friending: "true",
    activity_bar_enabled: "true",
    journal_activity_bar_enabled: "true",
    journal_settings: {
      debug_menu_enabled: false,
      focus_animation: true,
      compact_header: true,
      friends_button: true,
      reverse_scroll_direction: false,
      streak_visualization: true,
      streak_visualization_style: "gradient",
      streak_header_minimum_count: 0,
      streak_visualization_minimum_count: 2,
      overlay_indicators: {
        location: true,
        music: true,
        static_content: true,
        weather: true
      }
    },
    qr_code_config: { profile_enabled: true, scanning_enabled: true },
    custom_profile_pics: "true",
    profile_menu_v2_enabled: "true",

    // CDN, cache & storage
    cdn_domain_replacements: {
      [CDN_SOURCE_HOST]: CDN_TARGET_HOST
    },
    cdn_domain_replacements_video: "true",
    storage_bucket: "gs://locket-img",
    storage_bucket_video: "gs://locket-video",
    image_cache_max_age_sec: "157680000",
    image_cache_max_size: "400000000",
    history_cache_age_days: "1000",
    user_cache_max_age_sec: "691200",
    friends_cache_max_age_sec: "2592000",
    image_fetch_cache: "true",
    image_cache_use_shared: "true",
    use_doc_dir_for_image_cache: "true",
    efficient_history_cache_invalidation: "true",
    timestamp_based_history_fetches: "true",
    get_latest_moment_v2: "true",
    fetch_users_from_cloud_function: "true",
    refresh_interval: "60",
    firestore_refresh_v2: "true",
    firestore_refresh_v3: "true",
    keychain_access_retries: "true",
    blocked_users_cached_sync_enabled: "true",
    beta_features_enabled: "true",
    join_testflight_enabled: "true",
    safety_center: "true",
    help_center: "true",
    support_v2: "true",
    privacy_choices_setting: "true",
    request_att_permission: "true",
    invite_link_preview_variant: "4",
    share_history_config: { prompt_enabled: false, fetching_enabled: true },
    share_history_prompt_enabled: "false",
    use_thumbnails_for_sharing: "true",
    use_thumbnails_in_timeline: "true",
    persist_onboarding_step: "true",
    onboarding_contact_permission_step: "true",

    // Overlay & danh sách caption
    overlay_navigator_enabled: "true",
    overlays_v2_config: { suggestions_enabled: true },
    captions_enabled: "true",
    music_caption_enabled: "true",
    music_caption_song_preview_enabled: "true",
    link_caption_link_enabled: "true",
    overlay_dynamic_captions: [
      "standard", "poll", "color_palette", "review", "music", "location",
      "weather", "time", "streak", "star_sign", "party_time", "locket_count",
      "good_morning", "goodnight", "ootd", "miss_you", "custom", "phunu_2010", "halloween_2026"
    ],
    overlay_items: OVERLAY_SECTIONS
  };

  // ============================================================
  // 4. ĐÓNG GÓI CONFIG
  // ============================================================
  function applyRemoteConfig(payload) {
    payload.Attention = NOTICE_TEXT;
    const entries = payload.entries || (payload.entries = {});

    Object.assign(entries, toEntryStrings(PRE_STREAK_DATA));
    patchStreakConfig(entries);
    Object.assign(entries, toEntryStrings(POST_STREAK_DATA));
  }

  // ============================================================
  // 5. XỬ LÝ REQUEST / RESPONSE
  // ============================================================
  const payload = JSON.parse($response.body);
  const userAgent = readUserAgent($request.headers);

  if (userAgent.includes(TARGET_USER_AGENT)) {
    applyRemoteConfig(payload);
  }

  $done({ body: JSON.stringify(payload) });
})();