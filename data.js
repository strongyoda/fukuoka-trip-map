// 후쿠오카 · 기타큐슈 5박 6일 커플 여행 지도 데이터 (2027.01.03 ~ 2027.01.08)
window.TRIP_META = {
  title: "후쿠오카 · 기타큐슈 5박 6일",
  dates: "2027.01.03(일) ~ 01.08(금)",
  flightOut: "1/3(일) 15:35 인천 → 16:55 후쿠오카 (진에어 LJ459)",
  flightIn: "1/8(금) 13:00 기타큐슈 → 14:30 인천 (진에어 LJ388)"
};

window.CATEGORIES = {
  stay: { label: "숙소", emoji: "🏠", color: "#e11d48", bg: "#fff1f2" },
  tzuyang: { label: "쯔양 맛집", emoji: "🍖", color: "#ea580c", bg: "#fff7ed" },
  insta: { label: "인스타 맛집·카페", emoji: "📸", color: "#9333ea", bg: "#faf5ff" },
  tour: { label: "투어·교통", emoji: "🦁", color: "#0284c7", bg: "#f0f9ff" },
  kitakyushu: { label: "고쿠라·모지코", emoji: "⛩️", color: "#059669", bg: "#ecfdf5" },
  custom: { label: "내가 추가", emoji: "⭐", color: "#ca8a04", bg: "#fefce8" }
};

window.REGIONS = {
  fukuoka: { label: "후쿠오카", center: [33.5865, 130.4045], zoom: 14 },
  kitakyushu: { label: "고쿠라·모지코", center: [33.905, 130.915], zoom: 12 },
  tour: { label: "유후인·벳푸", center: [33.312, 131.415], zoom: 11 },
  all: { label: "전체", center: [33.62, 130.82], zoom: 9 }
};

window.DEFAULT_PLACES = [
  // ================= 숙소 =================
  {
    id: "stay-minoshima",
    name: "후쿠오카 숙소 · 미노시마 2026 신축 에어비앤비",
    jpName: "博多区美野島3丁目 (MrMax Select 美野島店 近く)",
    category: "stay",
    region: "fukuoka",
    day: "1/3~1/6 (3박)",
    lat: 33.57616,
    lng: 130.42035,
    address: "福岡県福岡市博多区美野島3丁目 (에어비앤비 안내 반경 중심)",
    hours: "체크인 16:00~22:00 / 체크아웃 10:00 (당일 12시부터 짐 보관 가능)",
    warning: "에어비앤비 확정 후 정확한 번지수를 받으면 아래 '위치 수정'으로 핀을 업데이트하세요!",
    menu: "30㎡ 신축 · 세탁기/욕실건조기 · 24시간 MrMax 마트 4분 · 로손 5분",
    tips: "공항 국제선 → 택시 15분(약 2,000엔) / 하카타역 → 택시 6분(약 1,000엔) 또는 47번 버스. 겨울 에어컨 난방이 건조하니 수분크림 챙기기!",
    sourceUrl: "https://www.airbnb.co.kr/rooms/1660545687914556922",
    sourceLabel: "에어비앤비 열기",
    editableLocation: true
  },
  {
    id: "stay-kokura",
    name: "기타큐슈 숙소 · JR규슈 스테이션 호텔 고쿠라",
    jpName: "JR九州ステーションホテル小倉",
    category: "stay",
    region: "kitakyushu",
    day: "1/6~1/8 (2박)",
    lat: 33.886802,
    lng: 130.882351,
    address: "福岡県北九州市小倉北区浅野1-1-1",
    hours: "JR 고쿠라역 직결 (체크인 전·후 프론트 무료 짐 보관 가능)",
    warning: "",
    menu: "고쿠라역 직결 4성 · 조식 불포함 (2박 17만원대)",
    tips: "1/6 하카타에서 신칸센 15분 타고 내려서 바로 짐 맡기기 최고! 1/8 기타큐슈 공항버스도 바로 앞에서 탑승.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=JR%E4%B9%9D%E5%B7%9E%E3%82%B9%E3%83%86%E3%83%BC%E3%82%B7%E3%83%A7%E3%83%B3%E3%83%9B%E3%83%86%E3%83%AB%E5%B0%8F%E5%80%89",
    sourceLabel: "구글맵 정보"
  },

  // ================= 쯔양 맛집 =================
  {
    id: "tz-nikumaru",
    name: "니쿠마루 하루요시점 (쯔양 4탄 · 노른자 우설)",
    jpName: "焼肉酒場 にくまる 春吉店",
    category: "tzuyang",
    region: "fukuoka",
    day: "1/4 또는 1/5 저녁 추천",
    lat: 33.588398,
    lng: 130.404351,
    address: "福岡県福岡市中央区渡辺通5-1-26",
    hours: "17:00~23:00 (L.O. 22:30) · 부정휴",
    warning: "인기 많아 방문 전 구글맵/타베로그 예약 여부 확인 권장",
    menu: "노른자 우설, 소고기 특수부위 야키니쿠",
    tips: "미노시마 숙소에서 택시 5~7분 최단거리! 여자친구와 저녁 야키니쿠 코스로 1픽.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E7%84%BC%E8%82%89%E9%85%92%E5%A0%B4+%E3%81%AB%E3%81%8F%E3%81%BE%E3%82%8B+%E6%98%A5%E5%90%89%E5%BA%97",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tz-wangyoza",
    name: "왕교자 / 완교자 (쯔양 1탄 · 60년 노포)",
    jpName: "王餃子",
    category: "tzuyang",
    region: "fukuoka",
    day: "1/4 또는 1/5 저녁·야식",
    lat: 33.591853,
    lng: 130.40729,
    address: "福岡県福岡市博多区中洲2-5-9",
    hours: "17:30~02:00/03:00 · 매주 일요일 정기휴무",
    warning: "⚠️ 일요일 휴무! 도착일 1/3(일)은 쉬니 1/4(월)이나 1/5(화) 방문!",
    menu: "한입 교자, 미소버터라멘, 볶음밥, 부추달걀볶음",
    tips: "나카스카와바타역 도보 5분. 2차 야식+생맥주 코스로 딱 좋습니다.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E7%8E%8B%E9%A4%83%E5%AD%90+%E4%B8%AD%E6%B4%B2",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tz-chikae",
    name: "하카타 료우테이 치카에 (쯔양 2탄 · 대형수조 활어)",
    jpName: "博多料亭 稚加榮 福岡店",
    category: "tzuyang",
    region: "fukuoka",
    day: "1/5 플렉스 식사 추천",
    lat: 33.587752,
    lng: 130.392064,
    address: "福岡県福岡市中央区大名2-2-17",
    hours: "평일 17:00~22:00 / 주말·공휴일 런치 11:30~15:00, 디너 17:00~22:00",
    warning: "⚠️ 연초 휴무 확인 및 타베로그 사전 예약 필수 (가격대 높음)",
    menu: "활오징어회(다리 튀김·소금구이), 활어회, 명란정어리구이",
    tips: "아카사카역 도보 5분, 다이묘 쇼핑 동선! 매장 안 12m 대형 수조가 압권.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E5%8D%9A%E5%A4%9A%E6%96%99%E4%BA%AD+%E7%A8%9A%E5%8A%A0%E6%A6%AE+%E7%A6%8F%E5%B2%A1%E5%BA%97",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tz-hakataya",
    name: "하카타라멘 하카타야 가와바타점 (쯔양 3탄 · 290엔 라멘)",
    jpName: "博多ラーメン はかたや 川端店",
    category: "tzuyang",
    region: "fukuoka",
    day: "언제든 (24시간)",
    lat: 33.593574,
    lng: 130.408659,
    address: "福岡県福岡市博多区上川端町9-151",
    hours: "24시간 영업 · 연중무휴",
    warning: "",
    menu: "290엔 기본 돈코츠 라멘",
    tips: "캐널시티·나카스 바로 옆 가와바타 상점가! 아침 해장이나 간식으로 부담 없이 한 그릇.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E5%8D%9A%E5%A4%9A%E3%83%A9%E3%83%BC%E3%83%A1%E3%83%B3+%E3%81%AF%E3%81%8B%E3%81%9F%E3%82%84+%E5%B7%9D%E7%AB%AF%E5%BA%97",
    sourceLabel: "구글맵 검색"
  },

  // ================= 인스타 맛집 & 킷사텐 =================
  {
    id: "ig-hitonitachi",
    name: "식당 히토니타치 (인스타 아침 · 생선조림+솥밥 리필)",
    jpName: "食堂 ひと煮たち",
    category: "insta",
    region: "fukuoka",
    day: "1/5(화) 아침 추천",
    lat: 33.58728,
    lng: 130.40228,
    address: "福岡県福岡市中央区渡辺通5-5-5",
    hours: "08:00~14:00 (L.O. 13:00) · 일요일 휴무",
    warning: "⚠️ 완전 예약제(TableCheck) · 일요일 휴무! 1/5(화) 아침 사전예약 확인",
    menu: "생선조림 아침 정식, 오픈키친 조리, 솥밥 무한리필",
    tips: "미노시마 숙소에서 택시 5분! 니쿠마루 바로 근처 와타나베도리 80년 고택 감성.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E9%A3%9F%E5%A0%82+%E3%81%B2%E3%81%A8%E7%85%AE%E3%81%9F%E3%81%A1",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "ig-uokichi",
    name: "우오키치 소라리아 스테이지점 (인스타 아침 · 텐진역)",
    jpName: "博多海鮮処 魚吉 ソラリアステージ店",
    category: "insta",
    region: "fukuoka",
    day: "1/5(화) 아침 워크인 추천",
    lat: 33.589981,
    lng: 130.398943,
    address: "福岡県福岡市中央区天神2-11-3 ソラリアステージ B2F",
    hours: "조식 07:30~10:30 / 일반 11:00~22:00",
    warning: "",
    menu: "연어구이·고등어조림 조식 정식, 회, 명란밥",
    tips: "텐진역 직결이라 예약 실패 시 가장 편하게 워크인으로 먹을 수 있는 아침식사 맛집!",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E5%8D%9A%E5%A4%9A%E6%B5%B7%E9%AE%AE%E5%87%A6+%E9%AD%9A%E5%90%89+%E3%82%BD%E3%83%A9%E3%83%AA%E3%82%A2%E3%82%B9%E3%83%86%E3%83%BC%E3%82%B8%E5%BA%97",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "ig-sabataro",
    name: "사바타로 (인스타 아침 · 활고등어 구이·사시미)",
    jpName: "鯖たろう",
    category: "insta",
    region: "fukuoka",
    day: "1/5(화) 아침 (예약 시)",
    lat: 33.586485,
    lng: 130.390596,
    address: "福岡県福岡市中央区赤坂1-5-11 アバンダント89 1F",
    hours: "아침 3부제(07:30/08:30/09:30) · 점심 3부제(11:30/12:30/13:30)",
    warning: "⚠️ TableCheck 사전예약 필수 (현장 워크인 어려움)",
    menu: "활고등어 구이 + 고마사바 사시미 + 1인 솥밥",
    tips: "아카사카역 도보 3~4분, 치카에 바로 근처! 예약 성공하면 무조건 가볼 만한 1순위.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E9%AF%96%E3%81%9F%E3%82%8D%E3%81%86+%E7%A6%8F%E5%B2%A1",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "ig-osai",
    name: "쇼쿠도 오사이 (인스타 아침 · 계란·명란 솥밥)",
    jpName: "食堂おさい",
    category: "insta",
    region: "fukuoka",
    day: "1/5(화) 아침 (롯폰마쓰)",
    lat: 33.578939,
    lng: 130.378675,
    address: "福岡県福岡市中央区六本松2-5-1 THE GLOVE六本松 1F",
    hours: "아침~저녁 (요일별 변동 · 방문 전 예약/영업 확인)",
    warning: "⚠️ TableCheck 사전예약 권장 · 롯폰마쓰역(오호리 공원 옆)",
    menu: "명란 다시마키 계란말이 + 개인 솥밥 + 정갈한 반찬",
    tips: "롯폰마쓰역 도보 2~3분. 식사 후 바로 옆 오호리 공원 산책 코스로 딱!",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E9%A3%9F%E5%A0%82%E3%81%8A%E3%81%95%E3%81%84+%E5%85%AD%E6%9C%AC%E6%9D%BE",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "ig-itookashi",
    name: "로바타노 이토오카시 (인스타 아침 · 연어·장어 솥밥)",
    jpName: "炉端ノいとおかし",
    category: "insta",
    region: "fukuoka",
    day: "1/5(화) 아침 (롯폰마쓰)",
    lat: 33.578746,
    lng: 130.37841,
    address: "福岡県福岡市中央区六本松2-3-13",
    hours: "08:00~14:00 (점포 사정에 따라 변동)",
    warning: "⚠️ 사전예약 권장 · 쇼쿠도 오사이 바로 옆 건물!",
    menu: "화로 연어구이·장어구이 정식, 오차즈케, 갓 지은 솥밥",
    tips: "쇼쿠도 오사이와 도보 1분 거리! 둘 중 예약 열리는 곳 선택 + 오호리 공원 산책.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E7%82%89%E7%AB%AF%E3%83%8E%E3%81%84%E3%81%A8%E3%81%8A%E3%81%8B%E3%81%97",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "ig-yakata",
    name: "킷사 야카타 (인스타 감성 킷사텐 · @yakata_hakata)",
    jpName: "喫茶 館",
    category: "insta",
    region: "fukuoka",
    day: "🚨 1/3(일) 저녁만 가능!",
    lat: 33.59364,
    lng: 130.41101,
    address: "福岡県福岡市博多区冷泉町6-16",
    hours: "일 13:00~20:00(L.O.19:30) / 수·목 15:00~22:00 / 월·화 정기휴무",
    warning: "🚨 1/4(월)·1/5(화) 정기휴무! 가려면 도착일 1/3(일) 19시 전 방문 필수 (인스타 @yakata_hakata 연초 영업 확인!)",
    menu: "따뜻한 카페라떼 (+테이블 각설탕 1알 넣기!), 드립커피",
    tips: "재즈+앤틱 조명+손글씨 영수증 감성! 구시다신사앞역 도보 3분. 1/3 도착 후 저녁 전 커피 한 잔 코스로 도전해 보세요.",
    sourceUrl: "https://www.instagram.com/yakata_hakata/",
    sourceLabel: "인스타 영업확인"
  },

  // ================= 1/4 투어 & 교통 =================
  {
    id: "tr-fuk-airport",
    name: "후쿠오카 공항 국제선 (1/3 16:55 도착)",
    jpName: "福岡空港 国際線旅客ターミナル",
    category: "tour",
    region: "fukuoka",
    day: "Day 1 · 1/3(일)",
    lat: 33.5851,
    lng: 130.4442,
    address: "福岡県福岡市博多区大字青木739",
    hours: "진에어 LJ459 · 15:35 인천 → 16:55 도착",
    warning: "",
    menu: "비짓재팬웹 QR 미리 캡처",
    tips: "캐리어 2개 들고 환승하지 말고 국제선 택시 승강장에서 바로 미노시마로! 약 15분 / 2,000엔 전후.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E7%A6%8F%E5%B2%A1%E7%A9%BA%E6%B8%AF+%E5%9B%BD%E9%9A%9B%E7%B7%9A",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tr-hakata-tour",
    name: "하카타역 집합 · 로손 오리엔탈호텔점 (1/4 투어 & 1/6 신칸센)",
    jpName: "ローソン オリエンタルホテル福岡店 (博多駅 筑紫口)",
    category: "tour",
    region: "fukuoka",
    day: "Day 2 (1/4) & Day 4 (1/6)",
    lat: 33.5907,
    lng: 130.4221,
    address: "福岡県福岡市博多区博多駅中央街4-23",
    hours: "1/4(월) 07:40 집합 / 08:00 출발 (핑크색 소소버스투어 깃발)",
    warning: "⚠️ 좌석 선착순! 미노시마에서 07:15 택시 타고 07:30 도착 추천",
    menu: "1/4 사파리 투어 집합 장소 · 1/6 고쿠라행 산요 신칸센(15분)",
    tips: "하카타역 치쿠시 출구 바로 앞 오리엔탈호텔 1층 로손 전방 50m! 투어 복귀도 18:10~18:30 여기로 돌아옵니다.",
    sourceUrl: "https://experiences.myrealtrip.com/products/4634494",
    sourceLabel: "투어 상품 보기"
  },
  {
    id: "tr-yufuin",
    name: "유후인 (1/4 투어 1코스 · 10:00~12:30)",
    jpName: "由布院駅 / 湯の坪街道",
    category: "tour",
    region: "tour",
    day: "Day 2 · 1/4(월)",
    lat: 33.262616,
    lng: 131.355092,
    address: "大分県由布市湯布院町川北",
    hours: "투어 자유시간 10:00~12:30 (2시간 30분 · 점심 포함)",
    warning: "시간이 빠듯하니 온천 입욕보다는 긴린코 호수+유노츠보 간식·점심 집중!",
    menu: "금상고로케, 미르히 치즈케이크, 유후마부시 신(또는 간편 점심)",
    tips: "하카타에서 약 2시간 이동(중간 휴게소 10분). 버스 출발 시간 엄수!",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E7%94%B1%E5%B8%83%E9%99%A2%E9%A7%85",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tr-safari",
    name: "벳푸 아프리칸 사파리 (1/4 투어 2코스 · 13:00~15:00)",
    jpName: "九州自然動物公園アフリカンサファリ",
    category: "tour",
    region: "tour",
    day: "Day 2 · 1/4(월)",
    lat: 33.354,
    lng: 131.411528,
    address: "大分県宇佐市安心院町南畑2-1755-1",
    hours: "투어 13:00~15:00 (2시간 · A/B팀 교차 진행)",
    warning: "후레아이 소동물 먹이 체험은 현장 200엔 별도",
    menu: "정글버스 사자·코끼리 먹이주기 체험 (입장료 포함)",
    tips: "유후인에서 30분 이동. 산 위라 바람이 차니 패딩/장갑 꼭 챙기세요!",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E3%82%A2%E3%83%95%E3%83%AA%E3%82%AB%E3%83%B3%E3%82%B5%E3%83%95%E3%82%A1%E3%83%AA+%E5%A4%A7%E5%88%86",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tr-kamado",
    name: "벳푸 가마도 지옥 (1/4 투어 3코스 · 15:30~16:10)",
    jpName: "かまど地獄",
    category: "tour",
    region: "tour",
    day: "Day 2 · 1/4(월)",
    lat: 33.316223,
    lng: 131.472718,
    address: "大分県別府市鉄輪621",
    hours: "투어 15:30~16:10 (40분) → 하카타 복귀 18:10~18:30",
    warning: "",
    menu: "온천 구경, 족욕(수건 포함), 온천달걀·라무네(포함)",
    tips: "족욕하기 편하게 벗기 쉬운 신발·양말 추천! 이후 하카타까지 약 2시간 복귀.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E3%81%8B%E3%81%BE%E3%81%A9%E5%9C%B0%E7%8D%84",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "tr-kkj-airport",
    name: "기타큐슈 공항 (1/8 13:00 출국)",
    jpName: "北九州空港",
    category: "tour",
    region: "kitakyushu",
    day: "Day 6 · 1/8(금)",
    lat: 33.839,
    lng: 131.0317,
    address: "福岡県北九州市小倉南区空港北町6",
    hours: "진에어 LJ388 · 13:00 출발 → 14:30 인천 도착",
    warning: "",
    menu: "고쿠라역 → 공항버스 35~40분 (710엔 · 교통카드/현금)",
    tips: "공항이 아담해서 수속이 빠릅니다. 고쿠라역에서 10:00~10:20 사이 공항버스 타면 아주 여유로워요!",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E5%8C%97%E4%B9%9D%E5%B7%9E%E7%A9%BA%E6%B8%AF",
    sourceLabel: "구글맵 검색"
  },

  // ================= 기타큐슈 · 고쿠라 · 모지코 =================
  {
    id: "kk-tanga",
    name: "탄가시장 (기타큐슈의 부엌)",
    jpName: "旦過市場",
    category: "kitakyushu",
    region: "kitakyushu",
    day: "Day 4 · 1/6(수)",
    lat: 33.881312,
    lng: 130.879448,
    address: "福岡県北九州市小倉北区魚町4-2-18",
    hours: "보통 10:00~17:00 (점포별 상이 · 현금 준비 추천)",
    warning: "일찍 닫는 가게가 많으니 점심~오후 3시 이전 방문 추천",
    menu: "다이가쿠동(밥 사서 원하는 회·반찬 올려먹기), 어묵, 고로케",
    tips: "고쿠라역에서 도보 10분! 스테이션 호텔에 짐 맡기고 첫 점심 코스로 딱.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E6%97%A6%E9%81%8E%E5%B8%82%E5%A0%B4",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "kk-castle",
    name: "고쿠라성 & 리버워크",
    jpName: "小倉城",
    category: "kitakyushu",
    region: "kitakyushu",
    day: "Day 4 · 1/6(수)",
    lat: 33.884444,
    lng: 130.874256,
    address: "福岡県北九州市小倉北区城内2-1",
    hours: "09:00~19:00 (동절기 11~3월)",
    warning: "",
    menu: "고쿠라성 정원 산책, 옆 리버워크 쇼핑몰",
    tips: "탄가시장에서 걸어서 5~7분! 해 질 무렵 고쿠라성 라이트업이 예쁩니다.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E5%B0%8F%E5%80%89%E5%9F%8E",
    sourceLabel: "구글맵 검색"
  },
  {
    id: "kk-mojiko",
    name: "모지코 레트로 (커플 감성 항구 · 야키카레)",
    jpName: "門司港レトロ",
    category: "kitakyushu",
    region: "kitakyushu",
    day: "Day 5 · 1/7(목)",
    lat: 33.945752,
    lng: 130.963529,
    address: "福岡県北九州市門司区港町",
    hours: "상시 개방 (야키카레 맛집·전망실 낮~저녁 운영)",
    warning: "바닷바람이 꽤 차니 목도리·장갑 꼭 챙기기!",
    menu: "모지코 명물 야키카레, 전망실, 블루윙 도개교, 바나나맨 포토존",
    tips: "고쿠라역에서 JR 가고시마 본선 15분 컷! 오후에 가서 노을·야경까지 보고 돌아오면 최고.",
    sourceUrl: "https://www.google.com/maps/search/?api=1&query=%E9%96%80%E5%8F%B8%E6%B8%AF%E3%83%AC%E3%83%88%E3%83%AD",
    sourceLabel: "구글맵 검색"
  }
];

window.ITINERARY = [
  {
    day: "Day 1",
    date: "1/3 (일)",
    title: "후쿠오카 도착 · 미노시마 체크인",
    summary: "16:55 도착 → 택시로 숙소 이동 → 첫날 저녁 & 야카타 도전",
    items: [
      { time: "15:35~16:55", text: "인천 → 후쿠오카 공항 국제선 (진에어 LJ459)", placeId: "tr-fuk-airport" },
      { time: "17:40", text: "공항 → 미노시마 신축 에어비앤비 택시 이동 (약 15분 / 2,000엔)", placeId: "stay-minoshima" },
      { time: "18:30", text: "(영업 확인 시) 킷사 야카타 커피 한 잔 — 월·화 휴무라 이날만 가능!", placeId: "ig-yakata" },
      { time: "19:30", text: "하카타/텐진 저녁 식사 후 내일 아침 투어 위해 일찍 취침 (왕교자는 일요일 휴무)" }
    ]
  },
  {
    day: "Day 2",
    date: "1/4 (월)",
    title: "유후인 · 아프리칸 사파리 · 벳푸 투어",
    summary: "07:30 하카타 집합 → 하루 알차게 돌고 저녁엔 쯔양 맛집!",
    items: [
      { time: "07:15", text: "미노시마 → 하카타역 치쿠시 출구 로손 택시 이동 (5~7분)", placeId: "tr-hakata-tour" },
      { time: "10:00~12:30", text: "유후인 자유시간 & 점심 (긴린코 호수·유노츠보 거리)", placeId: "tr-yufuin" },
      { time: "13:00~15:00", text: "벳푸 아프리칸 사파리 & 먹이주기 체험", placeId: "tr-safari" },
      { time: "15:30~16:10", text: "벳푸 가마도 지옥 (족욕 + 온천달걀·라무네)", placeId: "tr-kamado" },
      { time: "18:30~", text: "하카타 복귀 → 저녁: 니쿠마루 하루요시점 (노른자 우설) 또는 왕교자!", placeId: "tz-nikumaru" }
    ]
  },
  {
    day: "Day 3",
    date: "1/5 (화)",
    title: "후쿠오카 아침맛집 · 텐진·다이묘 여유 데이",
    summary: "인스타 아침식사 + 쇼핑 + 쯔양 맛집 집중 공략",
    items: [
      { time: "08:30", text: "인스타 아침식사 택1: 히토니타치(예약) / 사바타로(예약) / 우오키치(워크인)", placeId: "ig-hitonitachi" },
      { time: "11:00~16:00", text: "텐진 · 다이묘 쇼핑 & 카페 (간식으로 하카타야 290엔 라멘)", placeId: "tz-hakataya" },
      { time: "17:30", text: "저녁: 치카에 활오징어회(예약 시) 또는 니쿠마루 야키니쿠", placeId: "tz-chikae" },
      { time: "21:00", text: "야식 2차: 나카스 왕교자 한입교자 + 생맥주!", placeId: "tz-wangyoza" }
    ]
  },
  {
    day: "Day 4",
    date: "1/6 (수)",
    title: "후쿠오카 → 고쿠라 이동 (신칸센 15분)",
    summary: "미노시마 체크아웃 → 고쿠라 호텔 짐보관 → 탄가시장 & 고쿠라성",
    items: [
      { time: "10:00", text: "미노시마 체크아웃 → 택시로 하카타역 이동", placeId: "stay-minoshima" },
      { time: "10:40", text: "하카타역 → 고쿠라역 산요 신칸센 (15분 컷!)", placeId: "tr-hakata-tour" },
      { time: "11:10", text: "스테이션 호텔 고쿠라 프론트 짐 보관", placeId: "stay-kokura" },
      { time: "12:00", text: "탄가시장 점심 (다이가쿠동·어묵) → 고쿠라성 & 리버워크", placeId: "kk-tanga" }
    ]
  },
  {
    day: "Day 5",
    date: "1/7 (목)",
    title: "모지코 레트로 · 커플 감성 산책",
    summary: "JR 15분 이동 → 항구·야키카레·노을·마지막 쇼핑",
    items: [
      { time: "11:00", text: "고쿠라역 → 모지코역 JR 가고시마 본선 (15분)", placeId: "kk-mojiko" },
      { time: "12:00~18:00", text: "모지코 레트로 산책 · 야키카레 점심 · 전망실 · 야경", placeId: "kk-mojiko" },
      { time: "19:30", text: "고쿠라 복귀 → 마지막 밤 이자카야 & 돈키호테 쇼핑", placeId: "stay-kokura" }
    ]
  },
  {
    day: "Day 6",
    date: "1/8 (금)",
    title: "기타큐슈 → 인천 귀국",
    summary: "고쿠라역 공항버스 → 13:00 출국 → 14:30 인천 도착",
    items: [
      { time: "10:10", text: "고쿠라역 → 기타큐슈 공항버스 탑승 (약 35~40분 / 710엔)", placeId: "stay-kokura" },
      { time: "11:00", text: "기타큐슈 공항 도착 · 수속 및 면세점", placeId: "tr-kkj-airport" },
      { time: "13:00~14:30", text: "기타큐슈 → 인천 (진에어 LJ388)", placeId: "tr-kkj-airport" }
    ]
  }
];

window.DEFAULT_CHECKLIST = [
  { id: "chk-vjw", text: "비짓재팬웹(Visit Japan Web) 2인 각자 입국·세관 QR 등록" },
  { id: "chk-airbnb", text: "미노시마 에어비앤비 승인 확인 + 온라인 여권 등록 + 정확한 주소 업데이트" },
  { id: "chk-tour", text: "1/4(월) 소소버스투어 예약 + 업체 카톡 확정 메시지 확인" },
  { id: "chk-taxi", text: "카카오T 확인 + GO 택시(또는 우버) 앱 설치·카드 등록" },
  { id: "chk-esim", text: "일본 eSIM / 유심 구매 및 개통 준비" },
  { id: "chk-money", text: "트래블카드 엔화 충전 + 현금 1~2만 엔(야타이·탄가시장·버스)" },
  { id: "chk-rsvp", text: "식당 사전예약 체크: 사바타로/히토니타치(TableCheck), 치카에/니쿠마루" },
  { id: "chk-shinkansen", text: "1/6 하카타→고쿠라 신칸센 외국인 할인권(약 1,600엔) 또는 현장 구매" },
  { id: "chk-pack", text: "110V 돼지코, 보조배터리, 목도리·장갑(모지코 바람), 립밤·수분크림, 멀미약" }
];
