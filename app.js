/* ============================================================
   카페모아 (cafemoa) — app.js
   홈페이지와 제작 기말 과제 · 프레임워크 없이 바닐라 JS 로 구현

   [구성]
     1) 상수와 예시 데이터 (전국 카페 46곳 · 리뷰 · 게시글 · 채팅)
     2) 저장소(localStorage) 유틸
     3) 전역 상태
     4) 공통 헬퍼
     5) 리뷰 · 즐겨찾기 계산
     6) 화면(뷰) 전환
     7) 홈 — 소개 · 취향 알고리즘 추천 · 인기 랭킹
     8) 카페 찾기 — 2단계 지역 · 가격 · 분위기 조건 검색
     9) 카페 상세 · 리뷰
    10) 커뮤니티 — 게시판 · 오픈 채팅방 · 1:1 메시지
    11) 마이페이지
    12) 로그인 · 회원가입
    13) 모달 · 토스트
    14) 이벤트 연결
    15) 초기 실행
   ============================================================ */
(function () {
  'use strict';

  var PREFIX = 'cafemoa:';

  /* 지역 필터 — 2단계 구조
     1단계 권역(area) → 2단계 세부 지역(district)
     카페 데이터는 area / district 두 값을 가지고, 카드에는 region(동네 이름)을 보여 줍니다. */
  var AREAS = [
    {
      key: '서울',
      districts: [
        { key: '마포구', sub: '연남·망원·홍대' },
        { key: '관악구', sub: '샤로수길' },
        { key: '성동구', sub: '성수' },
        { key: '강남·서초', sub: '' },
        { key: '종로구', sub: '서촌·북촌' },
        { key: '용산구', sub: '한남·이태원' },
        { key: '중구', sub: '명동' }
      ]
    },
    {
      key: '경기',
      districts: [
        { key: '성남', sub: '분당·판교' },
        { key: '수원', sub: '행궁동' },
        { key: '고양', sub: '일산' },
        { key: '파주·양평', sub: '' }
      ]
    },
    {
      key: '인천',
      districts: [
        { key: '연수구', sub: '송도' },
        { key: '중구', sub: '개항장·영종' }
      ]
    },
    {
      key: '강원',
      districts: [
        { key: '강릉·속초', sub: '안목·초당' },
        { key: '춘천·원주', sub: '호수·혁신도시' }
      ]
    },
    {
      key: '충청권',
      districts: [
        { key: '대전', sub: '둔산·은행동·대흥·도안·유성·갈마' },
        { key: '청주', sub: '성안길' },
        { key: '세종·공주', sub: '' }
      ]
    },
    {
      key: '전라권',
      districts: [
        { key: '전주', sub: '한옥마을·객리단길' },
        { key: '광주·담양', sub: '' },
        { key: '여수·순천', sub: '' }
      ]
    },
    {
      key: '경상·부산',
      districts: [
        { key: '부산', sub: '전포·광안리·해운대' },
        { key: '대구', sub: '동성로·수성' },
        { key: '경주', sub: '황리단길' }
      ]
    },
    {
      key: '제주',
      districts: [
        { key: '제주시·애월', sub: '애월·협재' },
        { key: '서귀포·성산', sub: '성산·중문' }
      ]
    }
  ];

  // 가격대 (아메리카노 1잔 기준)
  var PRICE_BANDS = [
    { key: 'low', label: '4천 원 이하', short: '4천 원 이하', test: function (p) { return p <= 4000; } },
    { key: 'mid', label: '5~6천 원대', short: '5~6천 원대', test: function (p) { return p > 4000 && p < 7000; } },
    { key: 'high', label: '7천 원 이상', short: '7천 원 이상', test: function (p) { return p >= 7000; } }
  ];

  // 목적 · 테마 (취향 추천 Q1)
  var PURPOSES = [
    { key: 'insta', label: '감성 사진', phrase: '필터 없이도 예쁜 감성 인테리어' },
    { key: 'study', label: '몰입 카공', phrase: '노트북 켜기 좋은 콘센트와 넓은 테이블' },
    { key: 'rest', label: '조용한 휴식', phrase: '조용히 쉬어가기 좋은 잔잔한 분위기' },
    { key: 'dessert', label: '디저트', phrase: '매일 구워내는 디저트 라인업' }
  ];

  // 분위기 (취향 추천 Q2 · 카페 찾기 필터) — 10종 · 음식 종류가 아닌 '공간의 분위기'만
  var MOODS = [
    { key: 'sunlit', label: '채광 좋은', phrase: '햇살이 잘 드는 창가 자리' },
    { key: 'vintage', label: '빈티지·앤티크', phrase: '오래된 물건과 나무 가구의 빈티지 무드' },
    { key: 'modern', label: '모던 미니멀', phrase: '정돈된 모던 미니멀 인테리어' },
    { key: 'terrace', label: '테라스·루프탑', phrase: '바깥 공기를 느낄 수 있는 테라스 자리' },
    { key: 'hanok', label: '한옥·전통', phrase: '마루와 마당이 있는 한옥 공간' },
    { key: 'japan', label: '일본풍·다다미', phrase: '다다미와 창호지, 낮은 자리의 일본풍 공간' },
    { key: 'europe', label: '유럽풍·프렌치', phrase: '크림빛 벽과 앤티크 소품의 프렌치 무드' },
    { key: 'wood', label: '우드·코지', phrase: '나무 가구와 낮은 조명의 포근한 무드' },
    { key: 'ocean', label: '오션뷰·자연뷰', phrase: '바다와 자연이 창을 가득 채우는 자리' },
    { key: 'quiet', label: '조용한·북카페', phrase: '말소리를 낮춘 조용한 책 공간' }
  ];

  // 분위기별 해시태그 낱말 — 분위기 필터·카페 태그를 #해시태그 검색어와 잇는 사전
  var MOOD_VOCAB = {
    sunlit: ['채광', '햇살', '창가', '채광좋은'],
    vintage: ['빈티지', '앤티크'],
    modern: ['모던', '미니멀'],
    terrace: ['테라스', '루프탑'],
    hanok: ['한옥', '전통', '한옥카페'],
    japan: ['일본풍', '다다미', '창호지'],
    europe: ['유럽풍', '프렌치'],
    wood: ['우드', '우드톤', '코지', '나무'],
    ocean: ['오션뷰', '바다뷰', '자연뷰'],
    quiet: ['조용한', '북카페']
  };

  // 방문 목적(Q1)도 해시태그로 찾을 수 있게 잇는 사전
  var PURPOSE_VOCAB = {
    insta: ['감성사진'],
    study: ['카공', '몰입카공'],
    rest: ['휴식', '조용한휴식'],
    dessert: ['디저트']
  };

  // 함께 가는 사람 (취향 추천 Q3)
  var COMPANIONS = [
    { key: 'solo', label: '혼자', phrase: '혼자 앉기 편한 자리' },
    { key: 'duo', label: '친구·연인', phrase: '둘이 마주 앉기 좋은 테이블' },
    { key: 'group', label: '소모임', phrase: '여럿이 앉을 수 있는 넓은 테이블' }
  ];

  // 메뉴 카테고리 필터 (카페 찾기)
  var MENU_CATEGORIES = ['커피', '차', '베이커리', '디저트'];

  // 편의시설
  var AMENITIES = [
    { key: 'outlet', label: '콘센트' },
    { key: 'wifi', label: '와이파이' },
    { key: 'bigtable', label: '큰 테이블' },
    { key: 'quiet', label: '조용한 좌석' },
    { key: 'terrace', label: '테라스' },
    { key: 'latenight', label: '늦은 밤까지' },
    { key: 'pet', label: '반려동물 OK' }
  ];

  // 리뷰 작성 시 고르는 방문 목적 태그
  var REVIEW_PURPOSES = ['몰입 카공', '감성 사진', '조용한 휴식', '디저트'];

  // 커뮤니티 게시판 카테고리
  var POST_CATS = [
    { key: 'all', label: '전체 글' },
    { key: '감성샷 투어', label: '감성샷 투어' },
    { key: '카공 명당', label: '카공 명당' },
    { key: '디저트·원두', label: '디저트·원두' },
    { key: '자유', label: '자유 이야기' }
  ];

  /* --- 카페 예시 데이터 (과제용 가상 데이터 · 전국 8개 권역 46곳) ---
     area: 1단계 권역 / district: 2단계 세부 지역 / region: 카드에 보이는 동네 이름 */
  var CAFES = [
    /* ---------- 서울 · 마포구 ---------- */
    {
      id: 'c12',
      name: '어반플랜트 합정',
      area: '서울',
      district: '마포구',
      region: '합정',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-12.jpg',
      purposes: ["study", "rest"],
      moods: ["wood", "terrace"],
      companions: ["solo", "duo"],
      tags: ["식물 가득한 집", "브런치", "마당 자리"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": true},
      hours: '10:00 - 22:00',
      addr: '서울 마포구 독막로6길 35',
      sig: '아메리카노',
      phone: '0507-1412-0396',
      oneline: '초록 식물 사이에서 브런치 먹는 합정 주택 카페',
      desc: '합정동 주택을 고쳐 만든 브런치 카페예요. 식물이 가득해 마음이 차분해지고, 마당 쪽 자리는 반려견과 함께 앉을 수 있습니다. 주말 오후에는 웨이팅이 생겨요.',
      favs: 376
    },
    {
      id: 'c2',
      name: '센트럴사이트 연남점',
      area: '서울',
      district: '마포구',
      region: '연남',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-02.jpg',
      purposes: ["study"],
      moods: ["modern", "quiet"],
      companions: ["solo", "group"],
      tags: ["스페셜티 로스터리", "핸드드립", "콘센트 많은 2층"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '08:00 - 22:00 (월요일은 17:00까지)',
      addr: '서울 마포구 연희로 29-1',
      sig: '아메리카노',
      phone: '02-335-7779',
      oneline: '핸드드립 라인업이 매주 바뀌는 연남동 로스터리',
      desc: '연남동 골목의 스페셜티 로스터리예요. 원두를 다크·라이트·디카페인으로 골라 내주고, 2층은 테이블 간격이 넓어 노트북 작업하기 좋습니다.',
      favs: 585
    },
    {
      id: 'c48',
      name: '시나모롤 스위트카페',
      area: '서울',
      district: '마포구',
      region: '홍대',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/visit-02.jpg',
      purposes: ["insta", "dessert"],
      moods: ["sunlit", "modern"],
      companions: ["duo", "group"],
      tags: ["시나모롤", "캐릭터 디저트", "AK플라자 홍대"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '평일 11:00 - 22:00 / 주말 10:30 - 22:00 (라스트오더 21:00)',
      addr: '서울 마포구 양화로 188 AK플라자 홍대 2층',
      sig: '시나모롤 컵케이크',
      phone: '0507-1443-0608',
      oneline: '홍대 AK플라자 2층, 온통 시나모롤인 디저트 카페',
      desc: '홍대입구역 4번 출구 앞 AK플라자 2층에 있는 시나모롤 테마 카페예요. 입구부터 시나모롤과 친구들 일러스트가 가득하고, 캐릭터 컵케이크·와플·피치소다가 인기입니다. 1인 1메뉴 주문이 필요하고 주말에는 현장 대기가 생겨요.',
      favs: 312,
      visit: true
    },
    {
      id: 'c49',
      name: '더 티 캐디',
      area: '서울',
      district: '마포구',
      region: '연남',
      price: 13000,
      priceLabel: '마리아쥬 프레르 티',
      img: 'assets/visit-03.jpg',
      photos: ['assets/visit-03.jpg', 'assets/visit-15.jpg', 'assets/visit-16.jpg', 'assets/visit-17.jpg', 'assets/visit-18.jpg'],
      purposes: ["rest", "insta"],
      moods: ["europe", "vintage"],
      companions: ["duo"],
      tags: ["애프터눈티", "영국식 티하우스", "마리아쥬 프레르"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": true, "latenight": false, "pet": true},
      hours: '12:00 - 21:00 (일요일 19:00 · 수요일 휴무)',
      addr: '서울 마포구 동교로51길 111 1층 (연남동)',
      sig: '애프터눈티 세트',
      phone: '0507-1413-7915',
      oneline: '연남동 끝자락, 3단 트레이로 나오는 영국식 애프터눈티',
      desc: '연남동 골목 1층에 있는 영국식 티하우스예요. 꽃무늬 찻잔과 3단 트레이에 스콘·샌드위치·디저트가 담겨 나오고, 마리아쥬 프레르 티를 골라 마실 수 있습니다. 애프터눈티 세트는 예약하고 가는 편이 좋아요.',
      favs: 146,
      visit: true
    },
    {
      id: 'c6',
      name: '카페공명 망원책빵',
      area: '서울',
      district: '마포구',
      region: '망원',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-07.jpg',
      purposes: ["rest", "study"],
      moods: ["quiet", "wood"],
      companions: ["solo", "duo"],
      tags: ["책과 빵", "3층 규모", "조용한 좌석"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '10:00 - 22:00',
      addr: '서울 마포구 월드컵로13길 22-3',
      sig: '공명라떼',
      phone: '070-8845-6304',
      oneline: '서점과 빵집이 함께 있는 망원동 책카페',
      desc: '망원역 2번 출구 근처, 지하 1층부터 2층까지 이어지는 서점 겸 베이커리 카페예요. 책장 사이에 자리가 나뉘어 있어 조용히 앉아 있기 좋고, 소금빵 종류가 특히 많습니다.',
      favs: 95
    },

    /* ---------- 서울 · 관악구 ---------- */
    {
      id: 'c17',
      name: '커피볶는여자',
      area: '서울',
      district: '관악구',
      region: '샤로수길',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-17.jpg',
      purposes: ["rest", "study"],
      moods: ["wood", "quiet"],
      companions: ["solo", "duo"],
      tags: ["동네 로스터리", "항아리 티라미수", "조용한 2층"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '12:00 - 22:30',
      addr: '서울 관악구 관악로14가길 2',
      sig: '커볶라떼',
      phone: '0507-1396-2829',
      oneline: '샤로수길 골목, 원두 볶는 냄새가 번지는 작은 카페',
      desc: '샤로수길 안쪽 2층에 자리한 동네 로스터리예요. 직접 볶은 시그니처 블렌드로 내는 커볶라떼와 항아리 티라미수가 인기이고, 오후에는 조용합니다.',
      favs: 95
    },

    /* ---------- 서울 · 성동구 ---------- */
    {
      id: 'c1',
      name: '센터커피 서울숲점',
      area: '서울',
      district: '성동구',
      region: '성수',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-01.jpg',
      purposes: ["insta", "rest"],
      moods: ["sunlit", "terrace"],
      companions: ["duo"],
      tags: ["서울숲 뷰", "블루리본", "채광 좋은 창가"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '10:30 - 21:00 (월요일 휴무)',
      addr: '서울 성동구 서울숲2길 28-11',
      sig: '스윗라떼',
      phone: '0507-1448-2017',
      oneline: '서울숲이 창에 걸린 성수동 커피바',
      desc: '서울숲을 바라보는 성동구 커피바예요. 통창으로 햇살이 오래 들어오고, 디카페인 원두로 바꿔도 추가금이 없습니다. 월요일은 쉽니다.',
      favs: 95
    },
    {
      id: 'c13',
      name: '대림창고',
      area: '서울',
      district: '성동구',
      region: '성수',
      price: 6500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-13.jpg',
      purposes: ["insta", "rest"],
      moods: ["vintage", "wood"],
      companions: ["duo", "group"],
      tags: ["공장 개조 갤러리", "딸기 생크림 케이크", "넓은 홀"],
      amenities: {"outlet": false, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '11:00 - 22:00',
      addr: '서울 성동구 성수이로 78',
      sig: '딸기 생크림 케이크',
      phone: '02-499-9669',
      oneline: '옛 창고를 그대로 살린 성수동 갤러리 카페',
      desc: '성수동 공장 골목의 창고를 갤러리 카페로 고친 곳이에요. 층고가 높고 미술 작품이 걸려 있어 사진 찍기 좋고, 딸기 생크림 케이크가 대표 메뉴입니다.',
      favs: 1318
    },
    {
      id: 'c7',
      name: '어니언 성수',
      area: '서울',
      district: '성동구',
      region: '성수',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-04.jpg',
      purposes: ["insta", "dessert"],
      moods: ["vintage", "modern"],
      companions: ["duo", "group"],
      tags: ["팡도르", "붉은 벽돌 공장", "빵 진열대"],
      amenities: {"outlet": false, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '08:00 - 22:00 (주말 09:00 - 22:00)',
      addr: '서울 성동구 아차산로9길 8',
      sig: '팡도르',
      phone: '070-4353-3238',
      oneline: '낡은 벽돌 공장에서 갓 구운 팡도르 한 조각',
      desc: '성수역 2번 출구 골목의 벽돌 건물 카페예요. 중앙 매대에 빵이 산처럼 쌓여 있고, 슈거파우더를 얹은 팡도르가 시그니처입니다. 사람이 많아 자리를 먼저 잡는 게 좋아요.',
      favs: 1627
    },

    /* ---------- 서울 · 강남·서초 ---------- */
    {
      id: 'c3',
      name: '까치화방 강남점',
      area: '서울',
      district: '강남·서초',
      region: '강남',
      price: 4800,
      priceLabel: '아메리카노',
      img: 'assets/cafe-03.jpg',
      purposes: ["insta", "dessert"],
      moods: ["europe", "sunlit"],
      companions: ["duo", "group"],
      tags: ["꽃과 케이크", "플라워 케이크", "단체석"],
      amenities: {"outlet": false, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '11:00 - 22:00',
      addr: '서울 강남구 봉은사로4길 23 1층',
      sig: '딸기 생크림 케이크',
      phone: '02-558-6633',
      oneline: '꽃과 케이크를 같이 고르는 강남 디저트 카페',
      desc: '강남역과 신논현역 사이에 있는 플라워 디저트 카페예요. 케이크와 꽃다발을 함께 살 수 있어 선물용으로 많이 찾고, 홀이 넓어 여럿이 앉기 좋습니다.',
      favs: 325
    },
    {
      id: 'c9',
      name: '기욤 청담점',
      area: '서울',
      district: '강남·서초',
      region: '청담',
      price: 8000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-09.jpg',
      purposes: ["dessert", "insta"],
      moods: ["europe", "modern"],
      companions: ["duo", "group"],
      tags: ["프렌치 베이커리", "핑크 인테리어", "늦은 밤까지"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": true, "pet": false},
      hours: '11:00 - 24:00 (주말 10:00 - 24:00)',
      addr: '서울 강남구 선릉로152길 17',
      sig: '밀페이로얄',
      phone: '02-512-6701',
      oneline: '자정까지 여는 청담동 프렌치 디저트 살롱',
      desc: '프랑스인 셰프가 운영하는 전통 프랑스식 베이커리예요. 핑크 톤 인테리어에 테이블 간격이 넓고, 밤 12시까지 열어 늦은 시간 디저트를 먹기 좋습니다.',
      favs: 215
    },

    /* ---------- 서울 · 종로구 ---------- */
    {
      id: 'c10',
      name: '정이 있는 차',
      area: '서울',
      district: '종로구',
      region: '북촌',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-10.jpg',
      purposes: ["rest"],
      moods: ["hanok", "quiet"],
      companions: ["solo", "duo"],
      tags: ["북촌 전통찻집", "한과 세트", "경복궁 뷰"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '10:00 - 19:00 (라스트오더 18:30)',
      addr: '서울 종로구 북촌로5나길 52 1층',
      sig: '떡카스테라 한과세트',
      phone: '010-9639-0096',
      oneline: '북촌 골목 한옥에서 한과와 차를 천천히',
      desc: '북촌 언덕길 한옥을 고친 전통찻집이에요. 창밖으로 경복궁과 인왕산이 보이고, 유과·약과·인절미가 담긴 한과 세트가 인기입니다. 1인 1메뉴 주문이 필요해요.',
      favs: 130
    },
    {
      id: 'c4',
      name: '나무사이로 내자',
      area: '서울',
      district: '종로구',
      region: '서촌',
      price: 5300,
      priceLabel: '아메리카노',
      img: 'assets/cafe-05.jpg',
      purposes: ["rest", "study"],
      moods: ["hanok", "quiet"],
      companions: ["solo", "duo"],
      tags: ["한옥 로스터리", "블루리본", "아마레또 라떼"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": true, "terrace": true, "latenight": false, "pet": false},
      hours: '07:30 - 20:30',
      addr: '서울 종로구 사직로8길 21',
      sig: '아메리카노',
      phone: '070-7590-0885',
      oneline: '경복궁 옆 한옥에서 마시는 싱글 오리진',
      desc: '경복궁역 근처 한옥을 고쳐 쓴 로스터리 카페예요. 마루와 야외석이 있어 조용하고, 직접 볶은 원두로 브루잉 커피를 내줍니다. 아침 7시 반에 문을 열어요.',
      favs: 414
    },

    /* ---------- 서울 · 용산구 ---------- */
    {
      id: 'c16',
      name: '마일스톤 커피 한남점',
      area: '서울',
      district: '용산구',
      region: '한남',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-16.jpg',
      purposes: ["study", "rest"],
      moods: ["modern", "quiet"],
      companions: ["solo"],
      tags: ["호주식 카푸치노", "로스터리", "한남동 골목"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '10:00 - 20:30 (라스트오더 20:00)',
      addr: '서울 용산구 한남대로27가길 26 1층',
      sig: '플랫화이트',
      phone: '0507-1362-3052',
      oneline: '한남동 골목의 조용한 로스터리 카페',
      desc: '신사동에서 시작한 로스터리 브랜드의 한남점이에요. 두 가지 시그니처 블렌드로 아메리카노를 내주고, 테이블 간격이 넓어 혼자 앉아 있기 좋습니다.',
      favs: 138
    },
    {
      id: 'c5',
      name: '카페 타자기',
      area: '서울',
      district: '용산구',
      region: '한남',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-06.jpg',
      purposes: ["insta", "rest"],
      moods: ["vintage", "terrace"],
      companions: ["duo"],
      tags: ["레트로 소품", "노을 창가석", "루프탑"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '12:00 - 22:00 (월요일 휴무)',
      addr: '서울 용산구 신흥로 97-5 2층',
      sig: '초코타자기',
      phone: '0507-1324-2286',
      oneline: '신흥시장 2층, 타자기와 영화 포스터가 있는 카페',
      desc: '해방촌 신흥시장 안 2층에 있는 레트로 카페예요. 타자기와 2000년대 영화 포스터가 벽을 채우고, 큰 창으로 노을이 들어옵니다. 옥상 자리도 있어요.',
      favs: 95
    },

    /* ---------- 서울 · 중구 ---------- */
    {
      id: 'c47',
      name: '헬로키티 애플 카페',
      area: '서울',
      district: '중구',
      region: '명동',
      price: 8500,
      priceLabel: '시그니처 에이드',
      img: 'assets/visit-01.jpg',
      purposes: ["insta", "dessert"],
      moods: ["sunlit", "modern"],
      companions: ["duo", "group"],
      tags: ["캐릭터 카페", "애플 디저트", "명동 포토존"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '매일 10:00 - 22:00 (라스트오더 21:30)',
      addr: '서울 중구 명동6길 15 1·2층',
      sig: '셔벗 애플 티 에이드',
      phone: '0507-1457-6502',
      oneline: '명동에서 키티 얼굴 케이크와 애플 에이드를',
      desc: '명동역 6번 출구에서 걸어 3분, 1~2층을 쓰는 헬로키티 캐릭터 카페예요. 키티 얼굴 무스케이크와 사과 모양 디저트, 애플 에이드가 대표 메뉴이고 3층은 산리오 굿즈숍으로 이어집니다. 붉은 체크 테이블과 핑크 소품이 가득해 사진 찍기 좋아요.',
      favs: 268,
      visit: true
    },

    /* ---------- 경기 · 성남 ---------- */
    {
      id: 'c18',
      name: '카페 랄로 판교점',
      area: '경기',
      district: '성남',
      region: '분당',
      price: 7000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-18.jpg',
      purposes: ["dessert", "insta"],
      moods: ["sunlit", "ocean"],
      companions: ["duo", "group"],
      tags: ["운중저수지 뷰", "천연발효빵", "브런치"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '10:00 - 22:00 (평일 브레이크 15:00 - 16:00)',
      addr: '경기 성남시 분당구 하오개로 246',
      sig: '카페라떼',
      phone: '031-709-5711',
      oneline: '운중저수지를 바라보는 분당 브런치 카페',
      desc: '운중저수지 옆에 앉은 큰 브런치 카페예요. 통창 너머로 호수가 보이고, 천연발효빵과 브런치 메뉴가 인기입니다. 브런치 주문은 오전 10시부터 12시까지예요.',
      favs: 908
    },
    {
      id: 'c19',
      name: '플링크 판교점',
      area: '경기',
      district: '성남',
      region: '판교',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-19.jpg',
      purposes: ["study", "dessert"],
      moods: ["modern", "quiet"],
      companions: ["solo", "group"],
      tags: ["판교역 1분", "서울 3대 크로아상", "오픈 베이커리"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '08:00 - 20:00 (주말·공휴일 09:00 - 18:00)',
      addr: '경기 성남시 분당구 판교역로 166 1층 12호',
      sig: '크로아상',
      phone: '031-601-7222',
      oneline: '판교역 앞, 아침 8시에 문 여는 베이커리 카페',
      desc: '판교역에서 걸어서 1분 거리인 베이커리 카페예요. 오픈 주방에서 크로아상을 구워 내고, 출근 전 아침 커피를 들르기 좋습니다. 주말에는 9시에 열어요.',
      favs: 218
    },

    /* ---------- 경기 · 수원 ---------- */
    {
      id: 'c20',
      name: '경안당',
      area: '경기',
      district: '수원',
      region: '행궁동',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-20.jpg',
      purposes: ["rest", "insta"],
      moods: ["hanok", "vintage"],
      companions: ["solo", "duo"],
      tags: ["한옥 다도", "마당과 연못", "도자기 찻잔"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '11:30 - 21:00 (월요일 휴무)',
      addr: '경기 수원시 팔달구 화서문로31번길 8-15',
      sig: '홍차',
      phone: '0507-1304-3962',
      oneline: '행리단길 골목, 마당과 연못이 있는 한옥 찻집',
      desc: '수원 행궁동 행리단길 골목의 한옥 카페예요. 나무 대문을 열면 마당과 연못이 나오고, 좌식방에서 도자기 찻잔에 홍차를 내줍니다. 방마다 문이 있어 조용히 이야기하기 좋아요.',
      favs: 95
    },

    /* ---------- 경기 · 고양 ---------- */
    {
      id: 'c21',
      name: '파르코니도',
      area: '경기',
      district: '고양',
      region: '일산',
      price: 5800,
      priceLabel: '아메리카노',
      img: 'assets/cafe-21.jpg',
      purposes: ["insta", "dessert"],
      moods: ["terrace", "sunlit"],
      companions: ["duo", "group"],
      tags: ["루프탑 테라스", "직접 로스팅", "생딸기주스"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '11:00 - 18:00 (주말·공휴일 11:00 - 21:00)',
      addr: '경기 고양시 일산동구 월드고양로 102-65',
      sig: '파르코슈페너',
      phone: '031-994-0039',
      oneline: '일산호수공원 옆, 루프탑 있는 대형 베이커리',
      desc: '일산호수공원과 가까운 3층 베이커리 카페예요. 층마다 좌석이 다르고 옥상 루프탑과 야외 테라스가 있어 사진 찍기 좋습니다. 평일은 6시에 닫아요.',
      favs: 95
    },

    /* ---------- 경기 · 파주·양평 ---------- */
    {
      id: 'c22',
      name: '테라로사 서종점',
      area: '경기',
      district: '파주·양평',
      region: '양평',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-22.jpg',
      purposes: ["rest", "insta"],
      moods: ["ocean", "wood"],
      companions: ["solo", "duo", "group"],
      tags: ["북한강 뷰", "대형 로스터리", "정원과 테라스"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '09:00 - 21:00',
      addr: '경기 양평군 서종면 북한강로 990',
      sig: '아메리카노',
      phone: '1668-2764',
      oneline: '북한강을 앞에 둔 테라로사 서종 공장',
      desc: '북한강변에 자리한 테라로사 서종점이에요. 강을 향한 테라스와 넓은 정원이 있고, 직접 볶은 원두로 내린 커피와 구움과자를 함께 즐길 수 있습니다. 주차장이 넓어요.',
      favs: 1710
    },

    /* ---------- 인천 · 연수구 ---------- */
    {
      id: 'c23',
      name: '스탠다드 스퀘어',
      area: '인천',
      district: '연수구',
      region: '송도',
      price: 5200,
      priceLabel: '아메리카노',
      img: 'assets/cafe-23.jpg',
      purposes: ["insta", "rest"],
      moods: ["modern", "sunlit"],
      companions: ["duo", "group"],
      tags: ["송도 1공구 로스터리", "스쿱 케이크", "통창"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '09:00 - 22:00',
      addr: '인천 연수구 컨벤시아대로 50 101동 101-102호',
      sig: '블랙슈페너',
      phone: '0507-1426-5508',
      oneline: '송도 대로변, 원두 고르는 로스터리 카페',
      desc: '송도 1공구 대로변에 오래 자리한 로스터리 카페예요. 통창으로 채광이 좋고, 원두를 종류별로 골라 마실 수 있습니다. 스쿱 케이크와 수제 쿠키가 인기예요.',
      favs: 433
    },
    {
      id: 'c24',
      name: '카페꼼마 송도점',
      area: '인천',
      district: '연수구',
      region: '송도',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-24.jpg',
      purposes: ["rest", "study"],
      moods: ["quiet", "modern"],
      companions: ["solo"],
      tags: ["600평 북카페", "책 460석", "센트럴파크 근처"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '07:40 - 20:30',
      addr: '인천 연수구 센트럴로 263 IBS타워 1층',
      sig: '너티 플레저',
      phone: '032-719-7222',
      oneline: '책 600평, 송도에서 조용히 앉아 있기 좋은 북카페',
      desc: '송도 IBS타워 1~2층을 쓰는 대형 북카페예요. 열람용 책을 자유롭게 읽을 수 있고, 2층이 상대적으로 조용합니다. 아침 7시 40분에 열어요.',
      favs: 486
    },
    {
      id: 'c50',
      name: '토끼풀하우스',
      area: '인천',
      district: '연수구',
      region: '송도',
      price: 4000,
      priceLabel: '아메리카노',
      img: 'assets/visit-04.jpg',
      purposes: ["dessert", "insta"],
      moods: ["sunlit", "europe"],
      companions: ["duo", "group"],
      tags: ["파르페", "레터링 케이크", "파스텔 포토존"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '화~금 11:00 - 20:30 / 주말 11:30 - 20:00 (월요일 휴무)',
      addr: '인천 연수구 연구단지로55번길 16 125호',
      sig: '키티 파르페',
      phone: '0507-1482-9118',
      oneline: '송도 파스텔 디저트 카페, 토끼 케이크와 파르페',
      desc: '송도 엘테라스 상가 1층에 있는 디저트 카페예요. 토끼 모양 케이크와 파르페, 레터링 케이크로 유명하고 파스텔 소품과 거울 포토존이 곳곳에 있습니다. 매장에서 직접 만든 디저트가 쇼케이스에 가득해요.',
      favs: 224,
      visit: true
    },

    /* ---------- 인천 · 중구 ---------- */
    {
      id: 'c25',
      name: '팟알',
      area: '인천',
      district: '중구',
      region: '개항장',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-25.jpg',
      purposes: ["rest", "insta"],
      moods: ["japan", "vintage"],
      companions: ["solo", "duo"],
      tags: ["등록문화재 건물", "다다미방", "팥빙수"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '10:30 - 21:00 (토 20:30, 일 20:00 / 월요일 휴무)',
      addr: '인천 중구 신포로27번길 96-2',
      sig: '팥빙수',
      phone: '032-777-8686',
      oneline: '1890년대 일본식 건물 그대로, 개항장 다다미 카페',
      desc: '개항장거리에 남은 1890년대 목조 건물을 복원해 카페로 쓴 곳이에요. 2~3층은 다다미방으로 남아 있고, 직접 끓인 팥으로 만든 팥빙수가 유명합니다. 월요일은 쉽니다.',
      favs: 246
    },

    /* ---------- 강원 · 강릉·속초 ---------- */
    {
      id: 'c33',
      name: '보사노바 커피로스터스 강릉점',
      area: '강원',
      district: '강릉·속초',
      region: '안목',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-33.jpg',
      purposes: ["insta", "rest"],
      moods: ["ocean", "terrace"],
      companions: ["duo", "group"],
      tags: ["안목해변 루프탑", "전 층 오션뷰", "직접 로스팅"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": true, "latenight": false, "pet": true},
      hours: '08:00 - 22:00 (라스트오더 21:30 / 연중무휴)',
      addr: '강원특별자치도 강릉시 창해로14번길 28',
      sig: '아메리카노',
      phone: '033-653-0038',
      oneline: '안목해변 첫 루프탑, 5층 전부 바다뷰',
      desc: '안목해변 커피거리에 있는 보사노바 강릉점이에요. 1층부터 5층까지 전 층이 오션뷰로, 옥상 루프탑과 4층 좌식방에서 바다를 봅니다. 1층은 반려견 동반 공간이에요.',
      favs: 95
    },

    /* ---------- 강원 · 춘천·원주 ---------- */
    {
      id: 'c55',
      name: '어스17',
      area: '강원',
      district: '춘천·원주',
      region: '춘천',
      price: 6500,
      priceLabel: '아메리카노',
      img: 'assets/visit-10.jpg',
      photos: ['assets/visit-10.jpg', 'assets/visit-19.jpg', 'assets/visit-20.jpg', 'assets/visit-21.jpg'],
      purposes: ["rest", "insta"],
      moods: ["ocean", "sunlit"],
      companions: ["solo", "duo", "group"],
      tags: ["소양강 뷰", "리버뷰", "LP 뮤직홀"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '매일 11:00 - 21:30 (라스트오더 21:00)',
      addr: '강원 춘천시 신북읍 신샘밭로 766',
      sig: '어스17 아인슈페너',
      phone: '033-244-7876',
      oneline: '소양강이 통창에 걸린 춘천 대형 카페',
      desc: '소양강댐 근처, 붉은 벽돌 건물을 쓰는 대형 카페예요. 통창과 야외 정원 너머로 소양강과 대룡산이 보이고, 빈백에 앉아 강바람을 맞으며 아인슈페너를 마실 수 있습니다. 2층은 LP 뮤직홀로 운영해요.',
      favs: 612,
      visit: true
    },

    /* ---------- 충청권 · 대전 ---------- */
    {
      id: 'c51',
      name: '미뉴브',
      area: '충청권',
      district: '대전',
      region: '대흥',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/visit-05.jpg',
      purposes: ["dessert", "insta"],
      moods: ["modern", "sunlit"],
      companions: ["duo"],
      tags: ["꿈돌이 케이크", "크레이프 케이크", "성심당 근처"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '월·수~금 12:00 - 19:30 / 토 11:00 - 20:30 / 일 11:00 - 19:30 (화요일 휴무)',
      addr: '대전 중구 보문로260번길 34 2층 (대흥동)',
      sig: '꿈돌이 크이케',
      phone: '0507-1355-4247',
      oneline: '성심당 옆 2층, 꿈돌이 크레이프 케이크가 있는 곳',
      desc: '성심당 본점에서 걸어 2분, bhc 건물 2층에 있는 디저트 카페예요. 대전 마스코트 꿈돌이 얼굴을 크레이프로 감싼 꿈돌이 크이케가 시그니처입니다. 1인 1음료 주문이 필요하고 대기가 있으면 이용 시간이 1시간 30분으로 제한돼요.',
      favs: 356,
      visit: true
    },
    {
      id: 'c52',
      name: '샤르망',
      area: '충청권',
      district: '대전',
      region: '은행동',
      price: 10900,
      priceLabel: '메론파르페',
      img: 'assets/visit-07.jpg',
      photos: ['assets/visit-07.jpg', 'assets/visit-22.jpg', 'assets/visit-23.jpg', 'assets/visit-24.jpg'],
      purposes: ["dessert", "insta"],
      moods: ["vintage", "europe"],
      companions: ["duo", "group"],
      tags: ["캐릭터 카페", "과일 파르페", "은행동"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '매일 12:00 - 20:00 (라스트오더 19:30)',
      addr: '대전 중구 대종로480번길 43 2층 (은행동)',
      sig: '메론파르페',
      phone: '0507-1327-3918',
      oneline: '은행동 2층, 캐릭터 소품 가득한 과일 파르페 카페',
      desc: '중앙로역에서 걸어 3분, 은행동 2층에 있는 캐릭터 디저트 카페예요. 키티·리락쿠마 소품과 포토존이 가득하고, 생과일을 산처럼 올린 파르페와 소다가 대표 메뉴입니다. 시즌 메뉴는 방문 시기에 따라 달라져요.',
      favs: 172,
      visit: true
    },
    {
      id: 'c53',
      name: '로크하우스',
      area: '충청권',
      district: '대전',
      region: '은행동',
      price: 4500,
      priceLabel: '아메리카노',
      img: 'assets/visit-08.jpg',
      photos: ['assets/visit-08.jpg', 'assets/visit-25.jpg', 'assets/visit-26.jpg'],
      purposes: ["dessert", "rest"],
      moods: ["wood", "vintage"],
      companions: ["duo"],
      tags: ["꿈돌이 파르페", "소품숍", "업사이클링 공간"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '12:00 - 19:00 (수요일 휴무 · 라스트오더 18:00)',
      addr: '대전 중구 목척8길 10 (은행동)',
      sig: '꿈돌이과일파르페',
      phone: '042-322-0320',
      oneline: '꿈돌이 파르페와 소품숍이 함께 있는 은행동 카페',
      desc: '중앙로역에서 걸어 5분, 은행동 골목의 업사이클링 복합문화공간이에요. 1층은 카페, 2층은 소품숍으로 꿈돌이 공식 굿즈를 팔고, 생과일을 가득 올린 꿈돌이과일파르페가 시그니처입니다. 노키즈존으로 운영해요.',
      favs: 198,
      visit: true
    },
    {
      id: 'c54',
      name: '카페 데오',
      area: '충청권',
      district: '대전',
      region: '도안',
      price: 3000,
      priceLabel: '아메리카노',
      img: 'assets/visit-09.jpg',
      purposes: ["dessert", "rest"],
      moods: ["modern", "quiet"],
      companions: ["duo", "group"],
      tags: ["빙수", "수제 디저트", "자정까지"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": true, "terrace": true, "latenight": true, "pet": false},
      hours: '매일 10:00 - 24:00',
      addr: '대전 서구 도안북로93번길 10-3 1층 (도안동)',
      sig: '딸기 빙수',
      phone: '0507-1351-2927',
      oneline: '도안동 골목, 자정까지 여는 수제 디저트 카페',
      desc: '도안동 골목에 있는 넓은 디저트 카페예요. 직접 만든 케이크·쿠키·마카롱이 쇼케이스에 가득하고, 과일을 큼직하게 올린 빙수가 인기입니다. 좌석 간격이 넓어 카공이나 수다 모임 모두 편하고, 자정까지 열어요.',
      favs: 186,
      visit: true
    },

    /* ---------- 충청권 · 청주 ---------- */
    {
      id: 'c30',
      name: '고은당',
      area: '충청권',
      district: '청주',
      region: '청주',
      price: 5900,
      priceLabel: '아메리카노',
      img: 'assets/cafe-30.jpg',
      purposes: ["rest"],
      moods: ["hanok", "quiet"],
      companions: ["solo", "duo"],
      tags: ["한옥 찻집", "쌍화탕", "쑥절미 와플"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '11:00 - 18:00 (화요일 휴무)',
      addr: '충북 청주시 상당구 문의면 남계2길 35-11',
      sig: '드립커피',
      phone: '043-293-8436',
      oneline: '청주 외곽, 마당 있는 한옥에서 마시는 수제차',
      desc: '청주 문의면에 있는 한옥 카페예요. 마당을 둘러싼 한옥방에서 직접 끓인 쌍화탕과 대추차를 내주고, 쫀득한 쑥절미 와플이 잘 어울립니다. 문을 일찍 닫아요.',
      favs: 95
    },

    /* ---------- 충청권 · 세종·공주 ---------- */
    {
      id: 'c32',
      name: '온더기와',
      area: '충청권',
      district: '세종·공주',
      region: '공주',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-32.jpg',
      purposes: ["rest", "insta"],
      moods: ["hanok", "sunlit"],
      companions: ["duo", "group"],
      tags: ["한옥 브런치", "계룡산 뷰", "2층 통창"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '10:00 - 21:00 (라스트오더 20:00 / 휴무일 확인 필요)',
      addr: '충남 공주시 반포면 밀목재길 27-14',
      sig: '쌍화차',
      phone: '042-823-7123',
      oneline: '계룡산 자락 한옥에서 브런치와 전통차',
      desc: '공주 동학사 초입, 계룡산 자락에 앉은 한옥 카페예요. 아래는 기와지붕, 위는 통유리로 된 2층에서 산이 통째로 들어오고, 브런치와 전통차를 함께 팝니다.',
      favs: 95
    },

    /* ---------- 전라권 · 전주 ---------- */
    {
      id: 'c37',
      name: '목련을 부탁해',
      area: '전라권',
      district: '전주',
      region: '객리단길',
      price: 4000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-37.jpg',
      purposes: ["rest", "insta"],
      moods: ["hanok", "quiet"],
      companions: ["solo", "duo"],
      tags: ["객리단길 한옥", "합리적인 가격", "수제 케이크"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '12:00 - 22:00',
      addr: '전북특별자치도 전주시 완산구 전주객사3길 46-35',
      sig: '핸드드립커피',
      phone: '063-282-4004',
      oneline: '객리단길 한옥에서 4천 원 아메리카노',
      desc: '전주 객리단길 골목의 한옥 카페예요. 직접 고쳐 꾸민 한옥방에서 커피를 내주고, 가격대가 낮아 부담 없이 들르기 좋습니다. 수제 케이크도 직접 만듭니다.',
      favs: 95
    },

    /* ---------- 전라권 · 광주·담양 ---------- */
    {
      id: 'c38',
      name: '담양밤부리',
      area: '전라권',
      district: '광주·담양',
      region: '담양',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-38.jpg',
      purposes: ["rest", "insta"],
      moods: ["ocean", "wood"],
      companions: ["duo", "group"],
      tags: ["죽녹원 앞", "대나무 정원", "죽염라떼"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '10:00 - 20:00 (라스트오더 19:30 / 휴무일 확인 필요)',
      addr: '전남 담양군 담양읍 죽향문화로 403',
      sig: '죽녹원 죽염라떼',
      phone: '061-381-3939',
      oneline: '죽녹원 바로 앞, 대나무 정원을 낀 카페',
      desc: '담양 죽녹원 입구 앞에 있는 카페예요. 대나무밭을 바라보는 창가 자리가 좋고, 죽염 크림을 올린 죽염라떼가 시그니처입니다. 파스타와 돈까스 같은 식사도 팔아요.',
      favs: 95
    },

    /* ---------- 전라권 · 여수·순천 ---------- */
    {
      id: 'c39',
      name: '모이핀 오션점',
      area: '전라권',
      district: '여수·순천',
      region: '여수',
      price: 7000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-39.jpg',
      purposes: ["insta", "rest"],
      moods: ["ocean", "terrace"],
      companions: ["duo", "group"],
      tags: ["여수 바다뷰", "대형 주차장", "코코 오션 망고"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '09:00 - 20:30 (라스트오더 20:00 / 연중무휴)',
      addr: '전남 여수시 돌산읍 무술목길 50',
      sig: '코코 오션 망고',
      phone: '0507-1406-8343',
      oneline: '돌산도 바다를 정면으로 담은 여수 대형 카페',
      desc: '여수 돌산읍, 바다를 바로 앞에 둔 카페예요. 통창과 야외 자리 모두 오션뷰이고, 코코넛과 망고를 섞은 코코 오션 망고가 시그니처입니다. 주차장이 넓어요.',
      favs: 202
    },

    /* ---------- 경상·부산 · 부산 ---------- */
    {
      id: 'c40',
      name: '워킹홀리데이',
      area: '경상·부산',
      district: '부산',
      region: '광안리',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-40.jpg',
      purposes: ["insta", "dessert"],
      moods: ["ocean", "sunlit"],
      companions: ["duo", "group"],
      tags: ["광안대교 뷰", "브런치", "3층 통창"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '09:00 - 22:30',
      addr: '부산 수영구 광안해변로 235 3층',
      sig: '연어 에그베네딕트',
      phone: '0507-1338-3729',
      oneline: '광안리 해변이 창에 걸린 3층 브런치 카페',
      desc: '광안해변 대로 3층에 있는 브런치 카페예요. 통창으로 광안리 바다가 보이고, 저녁에도 브런치 메뉴를 주문할 수 있습니다. 주말에는 대기가 길어요.',
      favs: 1593
    },
    {
      id: 'c41',
      name: '모모후 전포',
      area: '경상·부산',
      district: '부산',
      region: '전포',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-41.jpg',
      purposes: ["rest", "insta"],
      moods: ["japan", "vintage"],
      companions: ["solo", "duo"],
      tags: ["일본 감성", "코타츠 좌석", "푸딩·당고"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '13:00 - 20:00 (주말 13:00 - 21:00 / 월요일 휴무)',
      addr: '부산 부산진구 전포대로256번길 15 1층',
      sig: '고양이 푸딩',
      phone: '0507-1478-0636',
      oneline: '전포 놀이터시장 골목, 코타츠에 앉는 일본식 카페',
      desc: '전포동 골목 1~2층을 쓰는 일본 감성 디저트 카페예요. 2층 좌석이 전부 코타츠로 되어 있고, 직접 만든 푸딩과 당고·키리모찌를 팝니다. 월요일은 쉽니다.',
      favs: 95
    },

    /* ---------- 경상·부산 · 대구 ---------- */
    {
      id: 'c42',
      name: '랑데자뷰 대구동성로점',
      area: '경상·부산',
      district: '대구',
      region: '동성로',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-42.jpg',
      purposes: ["dessert", "insta"],
      moods: ["europe", "vintage"],
      companions: ["duo", "group"],
      tags: ["루프탑", "크로플·두쫀쿠", "키링 체험"],
      amenities: {"outlet": true, "wifi": true, "bigtable": false, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '12:00 - 22:00',
      addr: '대구 중구 동성로2길 50-9',
      sig: '랑데자뷰 라떼',
      phone: '0507-1332-5843',
      oneline: '동성로 골목, 크로플과 키링 체험이 있는 카페',
      desc: '대구 동성로 안쪽에 있는 디저트 카페예요. 바닐라베이스에 에스프레소를 넣은 랑데자뷰 라떼와 크로플이 인기이고, 직접 그린 그림으로 키링을 만드는 체험도 합니다.',
      favs: 95
    },

    /* ---------- 경상·부산 · 경주 ---------- */
    {
      id: 'c43',
      name: '청수당 경주',
      area: '경상·부산',
      district: '경주',
      region: '황리단길',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-43.jpg',
      purposes: ["insta", "rest"],
      moods: ["hanok", "japan"],
      companions: ["duo", "group"],
      tags: ["한옥과 연못", "대나무 정원", "말차크림우유"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": true, "latenight": false, "pet": false},
      hours: '10:30 - 21:00 (주말 10:00 - 21:30)',
      addr: '경북 경주시 첨성로81번길 21-1',
      sig: '말차크림우유',
      phone: '0507-1392-5612',
      oneline: '황리단길 골목, 연못과 나룻배가 있는 한옥 카페',
      desc: '경주 첨성대 쪽 골목에 있는 한옥 카페예요. 대나무 정원을 지나 들어가면 연못과 나룻배가 나오고, 좌식 좌석이 연못을 향해 있습니다. 웨이팅 명단은 받지 않아요.',
      favs: 105
    },
    {
      id: 'c44',
      name: '오마모리 경주',
      area: '경상·부산',
      district: '경주',
      region: '황리단길',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-44.jpg',
      purposes: ["rest", "insta"],
      moods: ["japan", "hanok"],
      companions: ["duo", "group"],
      tags: ["일본풍 한옥", "말차 디저트", "말차당고세트"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": false, "latenight": false, "pet": false},
      hours: '10:30 - 20:30',
      addr: '경북 경주시 원화로181번길 13-2',
      sig: '말차빙수',
      phone: '0507-1364-0105',
      oneline: '대릉원 근처, 일본풍으로 꾸민 한옥 카페',
      desc: '경주 황리단길과 대릉원 사이에 있는 일본풍 한옥 카페예요. 넓은 실내에 소품이 곳곳에 놓여 있고, 말차빙수와 말차당고세트가 대표 메뉴입니다.',
      favs: 633
    },

    /* ---------- 제주 · 제주시·애월 ---------- */
    {
      id: 'c45',
      name: '봄날',
      area: '제주',
      district: '제주시·애월',
      region: '애월',
      price: 5500,
      priceLabel: '아메리카노',
      img: 'assets/cafe-45.jpg',
      purposes: ["insta", "rest"],
      moods: ["ocean", "sunlit"],
      companions: ["duo", "group"],
      tags: ["애월 바다", "노을 명소", "제주감귤밀크티"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": true, "latenight": false, "pet": true},
      hours: '09:00 - 21:30 (주문 마감 21:00)',
      addr: '제주특별자치도 제주시 애월읍 애월로1길 25',
      sig: '아메리카노',
      phone: '0507-1494-4999',
      oneline: '애월 바닷가, 노을 보기 좋은 작은 카페',
      desc: '애월 해안도로 옆에 있는 카페예요. 창가와 야외 자리에서 바다로 지는 해를 볼 수 있고, 제주 감귤을 넣은 밀크티가 인기입니다. 반려견과 함께 앉을 수 있어요.',
      favs: 1363
    },

    /* ---------- 제주 · 서귀포·성산 ---------- */
    {
      id: 'c46',
      name: '프릳츠 제주성산점',
      area: '제주',
      district: '서귀포·성산',
      region: '성산',
      price: 5700,
      priceLabel: '아메리카노',
      img: 'assets/cafe-46.jpg',
      purposes: ["rest", "study"],
      moods: ["ocean", "modern"],
      companions: ["duo", "group"],
      tags: ["성산일출봉 뷰", "프릳츠 원두", "잔디 마당"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": true},
      hours: '08:00 - 19:00',
      addr: '제주특별자치도 서귀포시 성산읍 일출로 222',
      sig: '아메리카노',
      phone: '064-782-2045',
      oneline: '성산일출봉과 바다가 창에 담기는 로스터리',
      desc: '성산일출봉 아래, 바다를 향해 앉은 프릳츠 제주성산점이에요. 창밖으로 일출봉과 오름이 보이고, 원두를 골라 커피를 내줍니다. 잔디 마당과 야외석도 있어요.',
      favs: 174
    },

    /* ---------- 경기 · 수원 (2026년 12월 직접 방문) ---------- */
    {
      id: 'c56',
      name: '테르소',
      area: '경기',
      district: '수원',
      region: '행궁동',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/visit-13.jpg',
      photos: ['assets/visit-13.jpg', 'assets/visit-12.jpg', 'assets/visit-11.jpg'],
      purposes: ["rest", "insta"],
      tags: ["고양이 있는 집", "수플레", "행궁동 골목"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": true, "latenight": false, "pet": true},
      hours: '12:00 - 20:00 (화요일 휴무)',
      addr: '경기 수원시 팔달구 화서문로48번길 33 1층 (신풍동)',
      sig: '기본 수플레',
      phone: '010-7723-8633',
      oneline: '행궁동 골목, 고양이와 수플레가 있는 작은 카페',
      desc: '행궁동 골목 안쪽, 주택을 고쳐 만든 작은 카페예요. 주문하고 20분쯤 기다려야 나오는 수플레가 대표 메뉴이고, 마당과 옥상 테라스에서 고양이들을 보며 쉴 수 있습니다. 자리가 적어 주말 낮에는 대기가 생겨요.',
      favs: 264,
      visit: true
    },

    /* ---------- 충청권 · 대전 (2026년 12월 직접 방문) ---------- */
    {
      id: 'c57',
      name: '썸머나츠',
      area: '충청권',
      district: '대전',
      region: '원신흥',
      price: 5000,
      priceLabel: '아메리카노',
      img: 'assets/visit-14.jpg',
      purposes: ["dessert", "insta"],
      tags: ["두쫀쿠", "키티 디저트", "원신흥동"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": false, "terrace": false, "latenight": false, "pet": false},
      hours: '10:00 - 21:00 (라스트오더 20:30 · 격주 월요일 휴무)',
      addr: '대전 유성구 원신흥남로41번길 3-2 1층',
      sig: '두쫀쿠 (두바이 쫀득쿠키)',
      phone: '042-822-3481',
      oneline: '원신흥동, 키티 디저트가 가득한 작은 디저트 카페',
      desc: '대전 유성 원신흥동의 작은 디저트 카페예요. 두바이 쫀득쿠키(두쫀쿠)와 키티 휘낭시에·마들렌, 파르페가 인기이고 키티가 올라간 라떼도 마실 수 있습니다. 매장이 아담하고 주차 공간이 없어 차로 가면 주변 주차장을 이용해야 해요.',
      favs: 198,
      visit: true
    },
    {
      id: 'c58',
      name: '멜로',
      area: '충청권',
      district: '대전',
      region: '갈마',
      price: 8900,
      priceLabel: '멜로 파르페',
      img: 'assets/visit-27.jpg',
      purposes: ["dessert", "insta"],
      tags: ["멜로 파르페", "정원 있는 카페", "떠먹는 케이크"],
      amenities: {"outlet": false, "wifi": true, "bigtable": false, "quiet": true, "terrace": true, "latenight": false, "pet": false},
      hours: '11:00 - 18:00 (라스트오더 17:00 · 화요일 휴무)',
      addr: '대전 서구 갈마역로25번길 67 1층 102호',
      sig: '멜로 파르페',
      phone: '0507-1396-1982',
      oneline: '갈마동 골목, 하얀 톤 정원이 있는 디저트 카페',
      desc: '갈마역 근처 골목의 작은 디저트 카페예요. 간판 없이 하얀 담장으로 둘러싸여 있고, 작은 정원 자리에서 사진 찍기 좋습니다. 멜로 파르페와 떠먹는 케이크, 고양이 푸딩이 인기이고 명란 토스트 같은 브런치 메뉴도 있어요. 화요일은 쉬어요.',
      favs: 173,
      visit: true
    }
  ];

// 사진으로 카페 찾기 — 대표 사진·방문 사진 특징 벡터 (tools/build-img-sigs.py 로 생성)
// g: 8×8 RGB 평균 그리드 · h: 색조 24칸 · s: 채도 8칸 · v: 명도 8칸
  var CAFE_IMG_SIGS = {
    c12: [{"g":[172,151,131,175,155,134,182,161,137,182,161,133,184,162,129,185,164,124,191,172,122,191,174,117,185,159,136,188,161,126,179,153,117,179,152,117,161,137,105,160,136,104,187,161,117,170,149,105,114,110,76,141,135,69,135,117,80,165,136,103,151,129,86,133,119,75,129,120,62,162,150,77,115,112,68,92,90,45,83,77,52,87,75,46,99,98,43,114,106,48,146,143,66,113,107,52,136,133,91,129,129,84,141,132,89,116,98,58,121,105,49,102,92,41,77,76,35,51,42,21,74,74,48,81,79,49,90,90,72,140,119,81,149,119,60,56,51,21,44,41,20,38,31,14,50,56,41,50,51,28,143,112,65,188,143,83,95,81,41,30,27,12,60,41,23,47,40,19,56,62,47,44,45,29,138,113,75,164,126,81,124,96,59,92,67,42,72,52,31,47,34,19],"h":[0,19,134,66,32,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[3,19,59,57,76,35,6,0],"v":[14,45,37,32,33,62,29,3]}],
    c2: [{"g":[28,40,25,56,89,42,48,57,54,11,28,33,28,48,22,27,28,20,17,11,9,23,16,13,33,49,26,49,80,39,46,85,39,15,30,29,18,27,15,22,22,16,18,14,12,11,8,6,21,16,7,16,20,10,36,55,28,36,34,32,20,27,19,29,28,31,32,27,26,28,23,19,41,24,12,20,28,13,27,32,19,17,18,16,19,29,16,15,16,15,25,22,22,32,25,23,87,58,35,27,31,13,59,60,38,97,72,58,46,50,30,12,11,8,46,38,41,41,37,38,162,122,87,56,50,40,59,52,38,88,72,63,89,76,56,38,30,21,28,25,29,37,24,29,133,99,79,89,80,67,81,67,50,126,99,83,126,97,72,60,46,35,29,26,21,79,51,45,110,85,53,117,98,74,125,106,87,143,119,97,130,107,80,95,79,52,72,57,40,21,18,16],"h":[21,83,56,13,3,4,27,26,3,1,0,0,0,2,10,2,1,0,0,0,0,1,1,2],"s":[26,26,46,61,47,24,11,15],"v":[102,64,33,21,17,9,6,2]}],
    c48: [{"g":[131,111,100,168,164,155,199,205,206,231,241,248,238,248,253,228,237,241,204,203,198,159,143,131,135,114,102,178,173,162,210,202,195,235,232,229,240,234,228,227,222,216,201,197,191,160,145,133,135,114,102,174,168,155,190,184,177,219,217,216,216,212,209,207,194,187,187,182,173,154,140,127,134,113,100,157,150,136,172,166,154,189,186,181,186,180,174,169,151,138,161,148,135,149,133,118,129,108,95,145,142,131,167,165,156,166,161,152,168,163,155,160,160,152,149,147,136,141,124,110,118,97,85,128,128,116,157,154,139,184,172,137,172,157,130,161,155,134,132,132,120,127,112,97,118,94,81,69,62,53,114,106,91,123,115,89,122,107,85,123,113,93,65,60,50,119,96,81,189,178,171,60,58,52,94,74,63,80,68,56,63,63,54,81,63,53,52,46,40,70,64,56],"h":[10,151,57,27,3,1,2,0,0,0,0,0,1,4,0,0,0,0,0,0,0,0,0,0],"s":[131,55,61,5,2,0,0,0],"v":[12,14,10,20,69,59,39,32]}],
    c49: [{"g":[94,78,78,64,60,53,124,106,88,107,100,84,103,90,77,107,99,79,112,108,92,103,100,83,92,90,81,93,82,73,99,65,42,112,106,92,113,109,103,100,100,89,142,119,90,132,106,76,26,27,22,88,72,57,122,104,79,110,93,60,107,87,67,142,108,93,175,160,144,171,163,151,59,56,47,122,112,103,114,99,81,128,124,100,103,102,93,44,40,28,132,125,114,179,174,163,59,58,54,90,83,75,124,120,105,70,71,66,65,68,62,70,61,56,91,90,82,76,79,76,169,160,149,164,154,137,199,188,171,54,52,43,60,46,25,44,38,27,129,124,103,76,80,76,112,102,80,134,127,119,132,109,87,92,53,35,61,44,30,29,27,20,74,48,31,69,60,49,55,50,36,51,46,38,110,85,65,74,38,27,106,88,70,25,25,19,43,28,18,71,46,31],"h":[35,74,88,33,10,3,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1,5],"s":[69,76,40,31,17,9,12,1],"v":[31,46,52,53,36,20,11,6]}, {"g":[149,152,141,167,156,139,175,160,145,155,140,121,180,173,156,209,200,183,129,119,102,175,154,128,234,233,225,179,176,167,52,57,55,23,29,29,50,43,27,50,42,26,118,116,103,139,136,120,230,227,220,204,201,192,63,68,68,18,25,25,16,19,17,23,25,22,47,49,45,80,81,74,108,109,107,50,53,53,19,22,22,17,19,17,52,43,25,51,39,21,101,98,85,165,158,139,65,62,58,151,147,138,74,67,54,140,137,130,37,36,28,91,78,61,102,86,69,118,104,90,160,141,132,200,198,192,148,144,129,191,188,182,113,90,75,176,162,137,111,102,79,147,130,108,167,162,155,172,171,165,119,112,92,175,173,169,87,77,63,186,178,159,171,164,146,168,158,141,75,73,60,60,50,40,53,49,35,49,50,43,11,13,11,51,43,36,84,76,58,113,87,68],"h":[9,34,119,49,13,1,1,0,0,0,0,1,8,1,0,0,0,0,0,0,0,0,4,15],"s":[100,78,37,22,11,7,0,0],"v":[59,35,24,22,24,31,41,18]}, {"g":[44,59,61,44,52,42,57,54,48,43,41,29,41,38,25,124,100,82,181,167,154,96,94,88,27,31,22,34,37,22,39,39,25,63,52,41,71,63,48,54,52,34,158,150,142,116,120,123,55,56,43,66,64,43,101,95,71,116,109,86,133,128,94,112,99,75,92,87,71,109,111,103,118,113,100,85,79,58,117,101,75,111,95,69,63,60,50,84,80,64,99,96,69,83,79,55,157,153,146,130,125,113,126,110,89,104,91,72,109,96,73,34,34,26,51,49,34,55,51,36,159,158,156,115,109,98,134,126,114,131,125,109,132,110,83,97,71,42,70,52,29,54,41,24,111,111,107,94,78,62,73,59,42,78,68,47,63,59,50,28,35,38,15,16,12,45,38,21,40,51,52,18,20,17,71,64,50,79,72,51,60,55,41,30,26,18,19,19,14,48,40,23],"h":[6,36,118,46,19,7,4,1,1,0,0,1,2,7,2,0,0,0,0,0,0,0,0,3],"s":[41,65,68,46,28,7,0,0],"v":[42,63,54,41,29,17,4,4]}, {"g":[142,138,133,167,164,160,144,138,130,200,191,174,171,158,142,87,78,63,66,66,55,98,96,83,145,144,138,248,248,247,177,172,162,89,80,63,61,54,42,71,62,45,132,125,102,161,161,149,86,84,76,189,188,180,120,113,99,133,122,100,73,75,71,89,78,60,125,116,95,193,192,183,42,41,35,78,79,70,94,88,78,122,116,100,82,78,67,85,76,63,161,155,137,185,183,180,59,53,44,31,30,25,38,39,33,42,43,39,49,50,46,74,75,68,120,120,111,169,171,168,65,59,55,66,66,60,35,38,32,50,44,35,46,47,42,48,49,43,73,72,64,131,133,130,34,29,23,41,39,34,36,35,30,32,32,27,27,28,23,31,32,28,45,46,42,78,81,77,53,50,41,33,33,29,27,28,23,39,33,27,35,33,24,20,21,19,23,23,20,82,83,80],"h":[3,13,156,47,21,4,2,0,0,0,0,0,0,2,3,2,0,0,0,0,0,0,0,2],"s":[113,90,31,18,3,0,0,0],"v":[48,70,42,27,22,19,14,13]}, {"g":[53,47,36,45,37,28,42,36,27,98,85,65,121,103,79,62,49,36,52,49,37,148,144,140,17,16,12,30,29,20,21,21,17,39,39,31,36,34,27,100,93,78,151,156,112,118,128,104,59,49,32,117,102,77,48,50,35,54,55,34,127,112,93,127,110,81,145,130,99,111,109,93,56,43,30,93,76,60,126,111,91,137,127,106,127,114,105,92,94,68,106,108,78,61,50,41,41,38,25,145,137,121,104,94,80,147,137,137,168,156,148,123,120,100,97,91,80,64,58,52,33,29,23,54,54,43,76,76,58,169,173,182,115,97,88,79,58,44,54,42,36,117,99,98,41,40,37,33,31,25,40,36,27,51,44,36,31,29,24,24,21,18,44,36,31,68,55,47,51,47,42,70,63,57,50,46,41,40,41,29,52,54,50,85,87,74,110,96,91,85,76,72],"h":[10,66,88,32,13,14,11,1,2,0,0,0,1,2,0,7,0,0,0,0,0,0,0,7],"s":[53,70,54,51,23,4,0,0],"v":[56,70,41,27,23,21,12,6]}],
    c6: [{"g":[76,37,7,78,35,2,88,42,7,86,42,12,89,55,37,182,184,182,184,190,190,86,65,61,72,42,19,41,16,5,74,41,22,69,35,17,74,43,31,160,154,151,140,142,144,61,46,47,88,55,33,39,18,8,99,73,59,66,44,33,38,23,23,193,189,186,223,222,215,51,39,38,87,53,31,51,26,12,83,59,46,80,55,35,68,42,21,185,188,185,164,175,185,60,38,31,90,56,33,56,31,11,96,62,41,94,57,32,93,58,33,158,149,142,150,151,151,121,98,84,97,61,31,88,47,12,125,89,47,163,117,69,174,134,84,113,90,67,87,70,62,141,114,83,91,55,23,78,38,6,84,54,26,96,72,48,108,88,67,81,74,74,91,73,59,88,66,37,95,55,15,98,56,16,118,88,54,159,132,96,116,111,103,168,167,164,161,155,147,74,33,2],"h":[13,170,62,2,1,0,0,0,0,0,0,0,0,4,2,0,0,0,0,0,0,0,0,1],"s":[39,18,22,35,35,30,30,47],"v":[15,52,72,38,24,22,22,10]}],
    c17: [{"g":[95,62,45,104,70,53,98,66,49,94,62,47,87,58,44,104,82,78,138,131,143,174,147,147,82,49,26,90,55,33,87,54,33,77,48,30,75,49,35,75,58,60,131,122,126,156,123,111,76,42,16,70,39,16,79,48,22,150,101,52,152,104,58,120,104,94,208,207,200,187,186,185,114,78,45,150,113,68,122,89,52,132,95,45,130,95,52,147,105,62,185,134,86,160,119,84,82,68,52,132,102,64,108,84,55,96,63,31,136,100,58,124,87,43,134,94,50,150,108,67,64,42,23,84,50,24,115,60,29,112,73,47,111,59,30,100,62,28,116,77,37,136,97,61,84,53,26,78,39,15,109,54,24,105,52,23,106,52,24,78,40,18,98,64,37,115,83,61,72,39,13,45,22,7,67,33,12,68,33,12,67,36,19,47,24,9,88,58,37,167,129,92],"h":[3,175,73,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,1],"s":[12,13,11,35,56,58,64,7],"v":[7,32,66,80,27,20,19,5]}],
    c1: [{"g":[178,141,101,153,121,88,169,142,114,160,134,110,153,129,106,148,123,99,143,119,95,146,123,98,177,142,104,166,131,95,150,140,120,147,145,136,144,139,132,153,149,132,145,142,124,121,120,101,171,138,103,156,124,91,150,135,115,170,170,165,177,175,159,155,156,140,129,130,114,138,140,116,168,136,105,156,123,92,163,139,118,164,153,142,167,160,140,127,91,87,37,35,32,107,100,87,169,137,104,156,125,95,144,124,108,171,159,150,174,174,174,123,92,84,36,33,32,127,124,116,170,139,108,161,130,103,129,114,102,120,101,87,102,84,71,86,69,59,58,47,37,49,39,30,159,128,100,150,121,97,88,78,71,120,104,94,118,102,92,87,73,64,66,53,43,56,45,35,146,117,90,132,105,84,133,119,110,173,163,162,187,177,177,144,131,125,98,82,69,107,92,80],"h":[2,142,92,3,9,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5],"s":[49,57,78,62,8,1,0,0],"v":[14,16,27,33,57,77,27,3]}],
    c13: [{"g":[133,109,101,91,70,67,56,52,58,65,82,103,49,55,71,39,41,48,26,25,24,40,33,23,203,184,167,155,131,127,70,63,73,81,103,129,34,35,41,41,37,32,79,68,52,150,125,94,154,159,170,205,185,165,145,138,143,109,140,176,62,64,68,134,119,95,196,175,143,157,137,110,168,157,145,203,183,156,164,170,183,137,172,207,140,145,147,177,164,143,182,166,142,133,115,90,222,191,144,199,176,143,106,99,100,100,98,100,90,82,76,90,76,62,133,117,96,116,101,80,222,192,146,174,137,103,153,111,96,141,125,115,99,84,69,61,48,35,71,56,40,32,25,17,179,144,99,168,107,71,132,93,69,148,124,109,114,92,72,106,80,57,67,52,36,67,48,29,148,92,50,166,94,54,134,101,76,171,133,105,86,70,55,63,48,35,67,50,35,78,53,29],"h":[5,95,110,1,0,0,0,0,0,0,0,0,0,10,24,3,1,1,0,0,0,0,1,2],"s":[25,61,82,48,24,15,0,0],"v":[20,37,37,30,33,52,35,12]}],
    c7: [{"g":[96,92,83,79,72,60,64,56,45,49,43,35,75,65,52,70,61,48,59,52,41,47,41,33,80,70,56,69,59,47,52,45,36,52,46,36,44,40,34,35,32,28,40,36,32,45,42,38,30,28,25,33,31,28,41,36,32,80,65,51,107,94,82,117,104,92,159,147,133,188,176,160,112,106,97,128,118,107,127,116,105,161,147,132,158,145,131,134,121,107,131,118,106,151,137,120,123,114,104,119,108,94,143,129,109,153,137,115,154,142,122,186,173,149,184,174,153,194,183,161,147,140,128,146,136,117,120,113,97,106,101,89,67,66,59,51,50,44,44,42,36,32,30,25,20,21,20,25,26,24,28,29,28,23,25,26,33,36,37,46,48,46,34,35,33,15,14,11,146,158,158,155,168,167,79,84,81,29,30,25,36,36,33,39,42,40,28,30,28,12,11,9],"h":[1,59,183,6,2,0,0,0,0,0,0,0,0,2,1,0,0,0,0,0,0,0,0,0],"s":[71,94,77,10,2,0,0,0],"v":[56,87,36,9,10,13,23,21]}],
    c3: [{"g":[22,20,14,21,21,15,18,18,13,15,16,11,17,17,12,18,18,13,21,21,15,25,24,17,9,11,8,51,56,54,47,52,48,71,76,72,48,53,50,66,70,67,48,51,49,45,48,45,28,37,19,114,123,112,77,81,81,164,159,152,95,99,98,189,195,196,115,121,124,143,151,154,14,20,11,104,116,82,52,60,60,158,139,102,95,80,69,145,157,132,79,89,70,114,123,97,22,21,15,92,94,94,108,109,107,134,131,130,87,86,85,151,156,139,77,82,78,109,112,108,63,51,26,57,47,39,72,69,57,76,71,57,85,78,65,93,81,62,80,77,69,79,79,67,100,103,79,95,99,80,114,119,100,158,162,136,156,156,132,115,103,83,115,112,97,139,140,122,97,99,73,122,124,94,152,153,124,178,179,153,123,123,104,112,108,88,93,82,65,120,118,102],"h":[6,31,50,39,67,37,7,2,2,3,1,0,3,5,2,0,0,0,0,0,0,0,0,0],"s":[59,72,59,29,23,10,3,0],"v":[84,26,25,36,33,25,20,7]}],
    c9: [{"g":[162,141,110,162,142,115,162,142,115,167,147,121,202,191,170,179,163,136,166,148,122,166,143,111,139,121,92,161,142,110,157,136,103,148,128,101,155,139,120,186,174,154,168,159,147,141,130,119,127,106,82,140,116,91,131,109,78,135,113,83,122,108,82,161,148,133,142,132,123,147,136,124,152,136,123,156,138,118,145,124,92,127,104,78,75,57,43,115,94,73,128,100,79,139,109,89,110,81,61,116,90,66,101,71,44,106,75,49,111,88,62,141,114,86,165,139,108,152,128,99,84,52,33,117,92,69,104,81,63,99,70,48,105,73,48,117,91,72,120,97,75,67,49,31,68,42,32,126,106,89,173,157,137,196,176,149,205,184,154,173,150,124,55,32,14,21,23,21,124,92,57,113,88,68,107,94,82,143,123,101,182,163,140,105,71,42,34,29,21,23,48,54],"h":[4,89,156,2,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0],"s":[17,56,83,49,20,15,14,1],"v":[8,19,39,48,59,46,31,6]}],
    c10: [{"g":[155,200,229,143,185,212,151,195,225,145,188,218,164,206,231,162,207,232,114,150,151,108,96,83,134,173,200,136,176,202,151,194,220,158,202,228,152,192,216,148,189,215,88,117,112,107,86,68,110,123,136,118,142,157,111,143,158,120,149,162,105,132,143,117,148,162,87,112,102,106,77,58,100,101,103,152,149,121,103,115,116,174,163,134,116,136,138,101,126,142,101,121,120,109,75,54,135,130,129,157,138,91,138,118,90,179,131,83,121,115,107,124,119,107,101,110,95,114,75,52,126,113,107,145,117,90,126,103,88,129,85,56,94,69,56,99,91,89,88,76,69,105,88,79,92,66,51,117,71,40,137,86,53,72,47,34,80,84,91,96,106,116,68,69,73,81,72,75,58,54,56,44,28,19,57,35,24,42,38,38,86,101,113,85,100,112,59,62,68,74,71,77],"h":[8,77,23,6,1,0,1,2,1,1,1,2,6,121,4,0,0,0,0,0,0,0,0,1],"s":[34,52,103,18,22,18,7,1],"v":[11,22,37,46,43,34,36,26]}],
    c4: [{"g":[65,33,33,100,86,89,88,77,79,85,67,67,54,43,48,114,108,109,177,177,176,155,154,155,67,34,34,90,74,77,64,50,53,102,88,88,99,83,81,96,86,88,203,210,215,158,167,178,71,38,38,128,118,120,113,101,97,110,93,89,132,126,125,171,157,152,181,160,154,119,106,110,71,39,41,157,147,143,197,197,199,172,163,153,177,166,156,183,171,166,169,158,152,147,147,146,68,37,40,144,133,132,152,142,151,130,120,116,150,134,128,160,139,129,166,151,141,128,127,134,70,39,42,127,109,106,80,48,46,89,51,45,103,69,66,166,156,151,224,233,237,158,154,159,66,36,40,115,99,106,85,43,39,142,115,109,207,210,208,151,146,144,192,201,209,145,146,154,60,31,34,139,122,120,185,170,156,199,198,191,204,206,204,178,182,186,108,100,109,115,112,125],"h":[105,50,13,0,0,0,0,0,0,0,0,0,0,4,6,3,2,4,1,1,1,2,7,56],"s":[118,44,25,43,26,0,0,0],"v":[3,20,63,38,33,40,39,19]}],
    c16: [{"g":[135,132,114,134,132,117,127,113,107,194,200,196,172,172,158,103,102,100,151,150,146,183,186,186,97,100,103,110,114,115,116,117,118,126,130,131,111,113,114,92,94,98,108,108,111,112,113,117,60,60,59,62,62,61,57,56,56,61,60,61,68,68,67,77,77,76,89,88,87,113,113,112,91,92,89,99,100,96,101,98,91,91,91,88,96,96,93,132,130,123,132,127,120,135,133,130,122,123,121,135,135,133,107,100,89,100,88,74,121,122,119,154,155,152,163,163,162,159,160,157,137,138,135,145,146,144,119,116,111,109,105,101,139,138,136,151,152,149,154,154,152,157,157,156,153,155,152,154,155,153,153,154,152,155,157,155,154,156,153,153,154,152,154,155,153,158,158,156,180,179,171,178,178,171,172,172,165,172,172,165,176,175,169,177,176,170,182,180,174,183,180,174],"h":[8,30,127,54,3,0,0,0,0,0,0,0,0,1,26,5,1,0,0,0,0,0,0,1],"s":[227,24,4,1,0,0,0,0],"v":[0,18,40,43,98,35,18,3]}],
    c5: [{"g":[95,70,36,112,96,86,116,105,115,117,102,110,108,79,35,149,129,105,146,131,116,126,112,100,82,58,26,90,98,151,156,155,244,182,162,237,44,28,10,193,165,217,143,154,245,43,74,157,116,82,32,84,92,145,127,138,239,161,144,231,43,28,12,199,154,197,169,142,203,45,59,125,140,109,54,45,45,67,51,63,114,95,118,218,46,31,11,75,85,132,21,54,113,48,63,128,60,40,18,72,53,36,8,18,32,18,58,123,41,28,10,89,92,87,24,42,82,41,45,81,79,46,17,31,21,13,8,11,17,20,19,22,26,16,9,18,17,14,66,56,45,40,27,23,3,2,2,4,3,3,0,0,0,17,13,16,18,14,14,0,0,0,12,11,10,8,5,5,2,1,1,4,3,3,30,22,18,46,32,20,32,19,10,0,1,1,14,12,10,18,15,13],"h":[5,19,63,8,0,0,0,0,0,0,0,0,0,0,59,58,22,9,4,3,2,2,1,0],"s":[47,14,34,32,45,38,26,18],"v":[99,24,20,25,23,13,8,43]}],
    c47: [{"g":[205,135,138,191,100,103,185,92,94,179,84,85,168,75,76,152,62,63,163,60,60,160,54,53,180,126,125,140,42,39,134,32,28,141,34,31,119,28,25,136,32,29,137,32,29,142,32,30,157,72,70,187,83,84,156,77,75,177,132,116,164,118,110,171,95,93,153,68,65,135,32,30,198,131,136,165,88,85,129,68,62,114,76,57,127,70,63,151,61,66,171,80,86,226,173,177,130,40,45,140,73,59,178,141,97,170,115,84,178,117,85,181,116,114,190,120,124,193,121,125,152,50,56,215,163,111,165,126,95,168,131,103,205,163,111,241,222,184,232,219,217,229,207,207,165,65,72,175,94,77,200,161,106,207,174,113,210,173,115,164,92,84,181,132,134,195,116,123,230,149,160,193,93,103,193,115,122,203,134,140,220,138,147,241,159,169,250,184,193,249,177,187],"h":[101,20,12,15,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,108],"s":[24,13,28,51,31,42,66,0],"v":[0,2,5,28,90,32,28,70]}],
    c18: [{"g":[34,30,19,46,41,24,68,69,60,163,135,142,164,165,177,175,171,180,172,170,178,163,162,172,78,70,41,76,62,43,85,80,56,161,145,155,161,183,202,160,180,198,157,185,209,141,168,190,60,55,29,56,49,28,70,58,42,162,142,120,172,160,130,181,178,170,167,200,229,163,195,225,37,33,21,51,41,26,112,79,57,159,125,84,140,115,81,137,132,122,172,205,236,171,204,236,55,46,29,35,27,18,182,126,94,147,110,73,146,108,67,135,130,126,174,206,238,173,205,239,69,51,32,96,48,42,204,145,105,168,113,75,125,79,52,123,103,93,116,115,121,112,109,115,44,34,30,73,67,71,120,82,52,87,59,39,48,39,26,87,64,58,78,53,48,71,49,42,76,74,75,53,48,50,35,28,25,55,53,46,106,98,98,94,58,61,50,28,21,48,28,22],"h":[15,75,54,22,2,0,0,0,0,0,0,0,0,50,20,1,1,0,0,0,0,0,1,13],"s":[37,37,62,49,54,13,3,0],"v":[24,57,27,24,22,42,33,26]}],
    c19: [{"g":[162,154,146,158,141,128,159,145,130,178,176,172,221,204,190,210,171,133,186,141,107,162,122,91,114,60,31,114,63,33,125,74,34,138,78,47,137,85,60,178,149,138,203,199,196,210,209,204,232,232,228,229,219,206,200,183,173,197,176,165,192,149,124,195,145,106,211,151,94,213,146,83,217,205,191,174,149,127,185,158,129,229,181,124,224,157,73,209,134,48,190,107,17,178,94,6,219,180,146,224,171,119,218,157,90,157,88,25,173,114,62,188,123,62,174,99,32,170,94,13,159,92,34,152,78,8,141,79,20,181,118,58,211,147,85,200,119,32,212,125,14,159,86,6,120,72,28,141,88,37,136,87,44,180,120,58,151,95,40,200,135,60,180,101,23,180,101,22,81,42,5,92,51,11,119,74,28,162,112,57,189,135,80,171,95,23,159,93,33,147,73,11],"h":[3,119,132,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[42,14,12,14,27,39,38,69],"v":[1,5,15,29,32,49,70,53]}],
    c20: [{"g":[188,177,152,187,179,152,200,194,173,149,127,102,111,81,65,137,118,113,138,114,91,124,104,101,190,181,156,192,184,159,203,198,176,134,109,83,113,85,69,152,132,126,130,103,80,151,130,123,195,186,161,197,190,162,207,203,181,121,95,72,121,98,84,154,147,143,111,87,65,176,171,167,201,190,159,141,118,94,113,87,62,101,72,47,124,97,82,124,106,94,107,81,58,174,167,172,175,148,120,97,71,53,85,62,37,143,123,110,165,151,140,153,137,123,138,115,96,146,125,108,128,86,53,109,79,54,125,103,80,135,104,82,107,76,56,88,55,39,80,52,42,97,78,77,138,96,62,72,41,22,75,44,31,91,63,58,90,69,67,78,61,61,62,51,49,49,40,34,118,82,61,88,60,48,77,58,48,54,39,27,50,36,21,46,32,17,40,27,13,28,16,6],"h":[23,121,81,23,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2,3],"s":[31,74,29,23,33,31,16,19],"v":[18,38,27,40,48,37,43,4]}],
    c21: [{"g":[160,163,181,177,187,210,136,177,227,116,174,231,122,180,234,108,169,229,105,170,232,92,147,172,140,142,158,76,62,56,162,180,204,146,167,174,169,193,229,161,188,226,161,184,215,117,125,103,106,104,111,59,62,45,136,146,158,136,150,141,150,167,194,156,176,208,133,155,161,157,134,113,63,41,39,41,42,30,81,88,55,105,103,67,117,121,85,108,117,91,114,112,82,148,116,88,59,35,32,34,34,27,62,48,46,138,100,78,157,126,101,153,128,108,123,94,81,124,91,76,52,33,37,62,44,50,81,75,85,174,123,101,195,141,113,172,135,116,201,164,145,162,134,120,57,36,41,61,37,39,68,67,81,172,123,108,206,146,120,202,154,131,190,166,152,176,143,131,66,59,76,58,49,59,30,31,43,149,107,97,201,143,121,191,139,117,136,109,99,141,116,105],"h":[19,92,6,4,3,8,7,1,1,0,0,0,0,40,61,1,0,0,0,0,0,1,2,9],"s":[22,59,70,75,20,9,0,0],"v":[5,41,36,21,24,28,56,44]}],
    c22: [{"g":[48,45,38,38,26,19,39,23,16,43,23,13,36,19,12,30,20,15,32,32,28,52,50,38,91,93,89,84,89,86,62,59,56,44,39,34,57,47,39,65,48,37,48,40,35,60,38,28,85,77,71,91,78,73,97,79,75,87,81,80,77,66,64,68,41,32,58,39,33,61,44,35,129,126,131,122,105,107,117,103,104,114,90,87,100,79,75,88,80,78,62,50,47,48,35,31,117,115,121,137,135,144,134,133,141,133,128,132,121,117,121,76,65,66,66,62,62,68,60,49,103,111,116,129,132,137,114,114,118,81,78,81,115,106,103,62,47,41,60,45,37,55,44,36,53,54,52,55,47,42,75,53,44,82,64,56,67,46,38,40,24,17,31,19,13,29,20,14,64,54,43,43,36,28,89,63,47,57,40,29,36,22,13,29,18,10,25,15,8,24,19,14],"h":[58,156,12,2,1,2,0,0,0,1,1,1,2,8,6,1,1,0,0,0,0,0,1,2],"s":[64,41,37,38,35,27,12,1],"v":[42,78,65,46,10,7,4,4]}],
    c23: [{"g":[187,192,173,194,212,205,202,213,192,193,204,190,191,202,175,193,204,175,198,201,186,204,206,190,156,157,150,148,157,159,140,154,159,187,205,205,192,207,207,198,211,205,207,198,192,194,191,180,49,65,89,49,65,90,69,80,103,191,188,180,193,191,178,191,207,219,197,200,205,172,173,173,83,93,102,142,144,138,187,182,167,204,199,183,202,204,201,188,186,166,186,181,166,196,195,186,211,204,182,172,180,175,200,149,119,190,169,145,163,165,151,227,155,12,212,141,30,208,197,175,93,127,154,201,165,146,186,141,97,202,182,142,161,169,170,181,104,12,152,97,39,100,131,163,76,101,125,85,98,105,83,94,97,78,77,89,143,139,148,76,88,108,78,100,128,167,180,199,217,208,187,216,208,187,212,204,183,201,194,174,178,173,157,152,155,146,132,144,144,162,166,161],"h":[11,21,111,15,7,1,2,1,0,0,0,0,1,34,50,1,0,0,0,0,0,0,0,0],"s":[100,73,15,13,14,9,5,26],"v":[1,3,25,18,17,24,146,21]}],
    c24: [{"g":[118,111,100,115,112,106,116,113,105,116,114,107,116,117,114,89,85,82,41,30,29,49,44,46,92,86,79,64,59,53,105,106,102,125,134,135,160,174,175,116,123,127,49,41,44,66,58,60,99,100,98,63,60,60,115,130,136,129,153,163,149,173,181,100,109,114,47,37,36,49,42,41,96,106,110,76,74,72,112,127,131,131,151,157,164,186,191,110,120,123,44,35,33,47,41,40,70,71,66,65,63,60,103,113,109,95,107,103,130,145,142,89,99,97,43,34,29,43,39,37,58,50,46,69,61,54,88,83,78,66,70,71,86,92,93,63,68,69,43,36,32,39,34,32,59,52,50,78,71,67,83,80,78,98,102,104,124,134,140,132,143,148,57,51,47,53,47,44,61,57,56,97,95,92,126,135,140,137,151,161,161,180,192,155,172,181,101,99,99,103,100,99],"h":[20,56,23,1,0,1,1,0,0,1,1,3,28,107,2,1,1,1,1,0,0,1,1,4],"s":[124,91,26,11,3,1,0,0],"v":[23,65,39,62,25,19,11,11]}],
    c50: [{"g":[95,88,96,99,90,98,81,72,76,83,72,76,96,72,79,109,93,100,126,127,133,134,136,145,107,102,108,117,114,121,122,116,123,134,127,135,145,139,148,157,157,169,138,134,139,123,120,123,166,164,166,178,178,179,184,177,174,198,190,190,168,167,160,156,152,127,169,168,164,158,157,162,194,172,181,191,178,180,170,151,150,168,151,148,220,211,199,182,167,148,205,191,180,207,202,199,194,163,173,182,166,169,185,164,157,130,117,113,140,131,120,201,190,155,192,184,150,199,197,197,186,153,158,150,157,144,196,161,157,147,131,123,148,131,130,115,89,94,134,108,113,183,164,167,173,143,146,160,132,134,156,154,146,181,180,172,212,194,194,216,200,199,220,213,210,217,215,211,210,199,196,226,220,214,229,224,218,231,224,220,234,229,225,227,224,220,219,217,213,211,210,206],"h":[17,20,23,29,7,2,2,5,7,2,0,0,0,1,1,1,1,1,0,0,0,5,56,76],"s":[162,69,22,1,1,0,0,0],"v":[0,0,20,35,51,44,60,45]}],
    c25: [{"g":[92,67,43,47,28,16,42,23,12,41,22,12,43,24,14,55,29,15,50,26,13,49,26,13,136,109,72,115,89,60,23,15,9,17,11,7,21,14,10,29,22,16,15,8,5,39,26,18,127,103,76,112,92,69,66,49,33,89,75,60,77,59,44,73,52,34,97,70,43,114,86,57,141,129,115,156,145,125,107,95,75,177,182,179,139,138,135,146,128,98,124,91,55,128,101,70,158,136,104,145,124,94,133,118,88,159,159,152,128,123,116,146,123,86,119,87,54,146,119,85,161,135,98,155,133,105,83,67,47,82,65,48,93,72,51,76,54,31,76,54,29,105,88,66,159,137,105,134,116,94,132,105,71,163,149,126,200,181,141,200,173,122,159,128,81,73,48,24,140,125,102,104,83,56,100,73,42,133,118,95,137,121,97,177,152,104,180,152,102,159,125,75],"h":[2,48,197,7,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0],"s":[15,24,45,60,62,35,15,0],"v":[40,29,29,47,52,36,17,6]}],
    c33: [{"g":[71,57,47,86,70,60,93,76,66,92,76,66,83,68,60,84,71,64,92,79,72,75,64,59,58,53,55,92,110,128,86,101,119,95,110,130,94,111,131,84,98,117,86,101,121,88,103,123,78,74,80,158,189,214,142,170,196,158,189,216,171,206,233,145,176,204,156,188,216,173,207,236,88,79,80,162,187,204,140,161,178,153,174,190,179,202,217,149,167,183,160,177,192,195,212,223,84,74,70,114,156,188,94,128,155,93,130,157,119,163,194,94,130,158,99,134,162,130,166,196,67,54,50,118,121,124,76,77,84,70,75,88,123,151,176,76,89,107,75,83,99,73,81,98,100,81,69,131,113,102,69,57,56,54,51,61,92,76,75,47,47,58,69,79,100,85,104,130,87,77,69,77,74,82,61,58,65,41,38,43,46,37,39,35,30,32,33,31,36,40,42,52],"h":[7,37,4,0,0,0,0,0,0,0,0,0,0,145,48,6,3,1,0,0,0,0,1,1],"s":[36,80,83,36,13,6,0,0],"v":[11,67,43,27,14,14,33,47]}],
    c55: [{"g":[155,154,125,161,163,109,172,169,118,95,89,58,104,100,67,130,134,108,150,163,112,139,145,99,139,145,116,175,178,123,169,174,120,96,91,61,113,112,82,133,148,116,144,159,120,127,138,111,147,152,123,183,193,137,184,194,138,96,99,67,119,124,91,158,172,135,169,181,140,164,174,141,140,145,128,170,176,162,196,201,190,139,144,126,148,149,135,200,213,183,185,212,155,189,210,162,125,123,121,188,189,188,181,174,167,158,153,145,153,148,139,159,148,141,164,163,162,165,164,163,80,55,46,84,60,48,97,78,56,100,79,51,103,65,46,149,96,82,128,112,106,134,121,116,66,38,29,58,33,22,38,27,15,60,42,24,77,50,37,133,102,83,96,59,45,98,65,52,36,22,16,39,23,16,38,19,12,49,24,14,55,28,18,72,40,28,87,49,36,93,57,44],"h":[25,78,23,22,51,41,13,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[59,38,56,38,36,22,6,0],"v":[9,30,43,40,38,61,22,11]}, {"g":[255,255,255,254,254,254,242,243,248,218,223,233,213,225,238,203,220,236,215,235,247,235,250,254,249,249,249,179,182,178,204,208,208,236,241,245,207,219,225,181,197,199,231,240,240,252,254,255,155,159,154,47,55,44,41,48,38,61,72,57,45,56,38,31,41,29,71,84,75,209,215,214,52,55,35,32,39,29,43,50,41,21,29,19,24,34,21,29,39,24,27,37,27,109,119,107,72,58,45,43,43,30,41,40,27,39,37,22,24,30,18,32,39,24,27,35,21,51,58,35,81,85,58,79,89,60,60,63,32,98,92,63,69,69,40,51,62,33,54,65,37,74,90,41,58,74,32,67,78,38,54,67,30,57,73,31,57,76,32,64,86,35,74,98,40,82,107,44,73,96,38,72,95,39,69,92,39,66,89,37,73,94,39,73,95,39,71,92,39,78,98,41],"h":[0,11,6,6,15,169,18,7,4,2,1,0,1,13,2,0,0,0,0,0,0,0,0,0],"s":[66,31,38,38,80,2,0,0],"v":[23,62,64,33,5,3,3,62]}, {"g":[120,147,176,127,154,184,137,162,190,146,169,193,158,177,199,169,186,203,186,197,206,208,210,210,108,133,151,145,171,192,158,178,197,171,184,197,183,189,196,203,199,195,220,204,189,244,222,197,107,123,130,164,178,184,196,200,200,214,207,200,219,204,189,239,216,192,245,224,198,248,229,198,21,26,25,40,47,45,161,165,159,202,199,190,196,193,182,164,158,143,171,159,136,160,151,120,40,47,45,20,26,20,52,60,55,85,96,96,73,85,84,35,45,40,20,27,21,23,28,21,57,62,53,52,60,44,52,62,37,44,56,24,38,52,21,40,52,23,40,52,23,42,54,23,34,44,19,32,46,15,33,47,14,34,48,14,36,49,16,45,53,25,42,52,20,45,54,25,28,41,13,28,40,13,30,42,13,28,41,13,29,40,15,43,51,29,39,46,23,40,48,25],"h":[0,11,44,3,7,86,13,2,1,1,1,1,3,36,46,0,0,0,0,0,0,0,0,0],"s":[49,71,44,15,30,45,0,0],"v":[23,102,9,5,6,25,58,29]}, {"g":[40,44,32,46,51,48,63,69,68,60,65,64,144,154,166,221,230,244,230,239,252,236,244,253,44,48,44,42,46,40,52,55,47,68,72,66,102,109,106,109,116,115,172,180,183,249,253,254,66,68,64,58,57,52,111,109,102,110,111,103,86,89,77,84,87,76,156,158,151,211,211,206,33,39,30,49,51,42,116,120,110,148,149,140,154,153,140,95,95,80,92,91,79,50,52,42,29,33,22,31,32,22,30,34,25,32,35,28,36,40,32,79,79,69,111,111,100,36,39,26,49,53,31,56,59,35,59,63,36,75,75,46,99,94,63,118,110,80,110,103,77,102,96,69,147,133,103,147,130,103,133,117,94,122,106,83,99,90,67,75,75,42,73,76,33,73,79,28,65,59,44,68,60,40,63,61,33,59,63,27,56,64,23,58,66,22,73,79,27,61,70,21],"h":[0,1,75,27,105,27,6,2,2,1,1,0,0,1,5,0,0,0,0,0,0,0,0,0],"s":[76,57,53,32,17,19,0,0],"v":[22,80,72,20,12,9,12,29]}],
    c51: [{"g":[30,30,16,21,21,10,16,16,8,14,14,7,16,15,9,15,15,9,20,18,14,13,15,9,19,21,9,24,22,12,41,29,22,36,20,16,36,19,17,40,29,25,69,51,43,58,45,33,46,28,20,72,53,32,67,46,31,91,69,60,71,56,49,50,35,27,88,101,64,87,87,60,66,36,31,103,72,50,100,73,54,123,119,92,110,98,80,104,79,69,49,61,29,48,26,22,127,87,81,184,165,137,195,184,120,155,160,135,135,133,98,158,132,100,109,85,66,75,45,44,214,179,169,223,211,143,215,203,129,219,200,163,223,204,129,201,182,116,181,164,98,106,83,58,201,138,142,207,169,168,209,177,176,214,168,169,208,159,148,179,142,103,156,128,85,108,72,59,176,63,81,189,68,90,187,68,89,180,65,84,166,59,74,137,50,59,108,40,44,87,31,34],"h":[57,15,12,68,7,4,4,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,86],"s":[8,24,43,51,98,31,0,0],"v":[40,56,31,23,21,28,31,26]}, {"g":[119,48,41,101,39,34,92,36,32,82,45,34,90,37,35,94,52,47,70,25,23,58,20,17,154,59,57,129,48,47,122,47,45,135,87,55,125,78,57,104,39,38,90,32,32,73,25,24,171,65,66,150,56,58,142,54,53,194,133,87,176,158,71,124,66,47,118,41,46,99,35,38,168,63,66,157,57,62,172,87,87,167,93,86,165,119,95,126,57,58,124,43,49,108,36,41,131,66,66,126,60,61,146,99,96,209,162,144,200,154,127,158,86,86,90,41,46,118,40,46,127,54,54,150,85,85,233,220,194,227,214,144,239,226,132,221,207,166,152,99,102,114,41,46,100,45,43,153,105,98,217,198,166,218,202,118,233,220,135,200,182,133,143,78,80,127,68,69,102,40,38,115,53,52,128,66,65,171,136,122,175,140,127,128,72,70,104,38,40,122,71,68],"h":[71,10,16,37,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,118],"s":[3,30,13,22,77,107,3,0],"v":[2,10,43,63,53,31,25,29]}],
    c52: [{"g":[86,92,97,84,88,94,97,81,89,75,69,72,130,136,127,81,91,96,64,70,73,44,48,50,91,98,105,104,109,112,180,171,153,188,183,173,88,119,122,104,113,120,101,108,114,92,99,106,106,111,115,123,125,121,130,141,113,122,142,110,76,92,91,136,124,120,171,173,165,118,121,124,106,98,72,170,154,121,161,144,123,68,83,58,104,96,87,118,108,95,123,116,113,127,115,125,113,85,65,212,151,91,117,102,83,86,90,54,147,136,91,159,157,133,110,94,100,148,149,159,149,116,111,156,116,71,128,112,83,141,116,101,221,173,153,240,209,173,98,83,89,146,150,158,158,154,157,174,154,153,162,130,130,108,89,88,110,96,90,190,113,63,141,120,110,151,154,161,153,150,146,168,163,160,164,158,153,154,147,150,151,127,136,162,143,147,160,161,165,149,153,158],"h":[13,72,43,27,10,9,7,4,1,0,0,1,11,7,5,0,0,0,0,0,0,1,13,32],"s":[114,66,29,21,13,7,5,0],"v":[4,13,37,63,45,58,21,15]}, {"g":[219,205,175,223,212,183,215,202,173,219,206,175,220,208,177,211,197,170,216,202,170,217,203,176,224,208,167,204,178,148,191,164,136,188,155,127,186,154,126,182,150,122,188,158,117,200,179,134,229,214,183,202,171,131,172,128,101,167,124,99,166,123,100,157,116,91,177,143,102,205,185,143,229,212,172,209,180,143,158,117,89,161,123,109,153,119,109,150,109,84,172,139,102,206,186,145,209,189,151,192,157,121,158,121,90,195,155,112,179,140,99,138,97,71,157,109,85,188,162,116,198,165,139,185,145,114,202,173,155,199,174,164,189,164,153,151,112,96,143,94,73,169,141,102,190,151,128,188,146,124,194,159,138,196,173,160,185,158,142,149,105,85,145,100,74,161,129,91,205,178,129,203,177,133,207,184,143,204,180,139,196,168,126,183,153,112,170,134,100,156,119,89],"h":[11,118,125,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],"s":[12,56,69,107,11,0,0,0],"v":[0,0,2,7,28,91,107,19]}, {"g":[164,140,99,169,146,106,173,151,112,176,153,114,176,154,114,173,151,112,171,149,111,170,149,114,160,135,96,165,145,109,160,143,114,166,153,124,164,152,128,163,151,129,166,154,132,161,148,119,146,117,88,165,145,108,135,120,99,159,149,135,143,142,139,115,110,117,130,123,118,146,132,112,160,121,99,150,119,90,145,113,84,153,138,110,112,95,85,112,98,98,128,103,82,118,97,71,166,107,113,155,111,95,159,144,122,149,121,104,172,157,126,202,190,157,213,193,158,139,116,94,167,139,127,167,150,124,177,165,147,164,146,127,177,153,105,175,150,97,182,156,99,121,101,69,172,151,103,165,148,121,174,158,144,145,126,102,118,99,70,52,44,33,77,64,43,106,87,58,167,145,119,188,164,140,193,169,148,196,174,155,175,152,130,154,132,109,146,125,98,154,131,104],"h":[7,46,181,8,1,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,3,5],"s":[24,55,98,68,8,1,0,0],"v":[3,2,15,33,53,117,28,5]}, {"g":[231,205,156,226,199,154,202,175,146,206,179,147,211,186,148,204,178,141,209,186,151,210,188,148,213,178,147,225,199,161,200,174,154,206,182,151,193,166,135,158,104,83,184,154,130,211,187,144,208,164,147,217,196,156,226,206,165,181,152,121,185,143,113,174,143,116,191,170,145,197,178,144,230,204,164,224,203,157,211,188,158,105,76,66,153,103,87,123,96,88,164,149,146,106,88,76,219,193,128,214,188,121,220,199,148,86,72,63,111,92,89,102,85,80,103,82,78,119,93,79,207,176,113,201,170,113,216,193,143,150,132,100,110,91,74,128,114,88,131,109,91,149,117,90,220,195,146,219,196,151,220,202,154,162,132,104,113,76,59,187,156,110,174,131,96,159,113,76,198,168,132,217,190,159,220,194,157,194,167,133,153,124,98,201,177,138,190,161,127,159,123,94],"h":[22,58,164,8,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],"s":[9,33,140,43,29,0,0,0],"v":[0,0,26,18,22,38,106,45]}],
    c53: [{"g":[138,130,114,163,151,120,194,172,135,196,167,141,153,123,101,176,154,140,164,154,146,178,167,159,179,159,117,169,149,110,184,162,121,166,136,107,166,132,108,227,219,213,230,223,218,228,221,216,215,203,175,212,198,171,208,193,172,170,134,106,176,139,117,214,202,191,235,233,217,232,226,224,232,226,224,197,180,156,186,142,89,175,140,113,185,152,130,187,143,113,217,192,137,233,228,225,225,220,217,192,160,127,201,144,82,194,166,129,198,183,155,203,160,101,221,188,136,236,231,226,193,188,183,193,187,180,192,179,163,191,175,151,203,187,160,214,202,185,230,225,218,235,230,225,188,183,176,187,181,174,190,184,177,203,196,190,215,207,201,226,220,214,234,227,221,235,228,222,218,211,204,229,219,214,226,217,212,218,210,205,225,217,212,230,222,216,234,226,218,236,228,220],"h":[12,67,156,16,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[141,26,48,23,17,0,0,0],"v":[0,0,1,3,26,56,69,100]}, {"g":[106,98,81,112,106,88,124,117,100,119,113,99,129,116,106,193,182,172,249,246,242,255,255,255,73,67,55,96,95,80,104,103,87,121,113,97,126,117,104,174,164,153,239,234,221,242,238,231,85,75,64,96,96,90,91,92,84,143,132,120,170,164,155,163,143,129,194,173,158,198,185,163,74,69,56,104,97,77,67,63,47,66,54,44,67,62,54,146,138,124,157,149,134,142,128,110,62,59,44,60,61,43,40,42,29,57,57,46,72,70,59,114,108,96,118,110,95,106,92,73,89,82,67,40,36,25,19,22,14,24,30,19,42,48,35,104,101,95,94,87,80,92,76,57,98,89,73,32,31,24,29,31,22,40,42,27,41,37,28,114,87,87,78,61,57,58,49,38,18,19,16,58,52,39,27,29,17,68,62,26,54,42,24,81,46,43,63,46,39,44,41,34],"h":[11,29,129,36,13,7,3,3,0,0,0,0,0,7,1,0,0,0,0,0,0,0,0,16],"s":[40,107,52,33,14,6,3,0],"v":[32,44,51,56,29,15,10,19]}, {"g":[225,209,182,224,207,176,224,208,181,223,206,180,222,205,179,219,201,174,205,182,155,205,179,149,220,207,181,206,188,160,192,173,147,173,155,133,165,146,123,169,150,127,160,139,116,191,171,140,172,159,136,187,166,144,191,156,136,163,149,129,85,78,66,159,142,121,156,134,112,211,177,157,181,167,141,190,173,147,183,166,142,169,157,140,153,141,122,181,168,152,170,150,126,197,171,157,199,186,162,193,175,150,178,161,137,155,140,121,151,139,119,152,137,117,182,166,143,206,192,166,202,187,163,189,170,142,179,161,137,155,136,114,152,136,115,142,127,109,162,148,124,199,186,161,161,142,107,164,145,117,147,125,99,168,143,117,175,153,129,159,138,116,179,164,138,193,180,154,105,87,53,107,89,63,57,50,34,97,84,66,117,102,83,142,126,104,182,169,143,165,159,136],"h":[5,20,227,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],"s":[4,167,69,9,4,1,0,0],"v":[4,4,6,8,57,94,57,25]}],
    c54: [{"g":[14,4,1,10,2,1,70,41,18,71,43,23,11,4,1,39,22,11,29,14,9,32,19,19,34,15,10,22,5,1,146,88,54,224,104,66,119,29,16,46,43,5,14,5,1,16,3,1,120,85,70,103,62,50,201,110,85,214,71,45,199,125,75,176,115,56,84,97,41,23,8,4,119,86,61,182,113,66,173,82,61,185,108,87,190,92,62,183,78,57,129,52,25,67,31,21,104,81,60,195,131,36,216,106,33,205,64,45,217,89,53,230,161,95,177,107,50,94,53,40,194,154,125,167,118,84,161,101,49,170,53,39,190,123,91,168,118,91,174,125,105,165,120,99,215,163,141,222,167,144,224,168,136,211,160,126,200,149,110,195,146,115,207,153,130,184,134,112,216,164,144,232,179,160,242,192,171,247,198,178,244,191,167,227,173,150,210,156,134,187,136,114],"h":[64,125,47,1,2,1,2,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,11],"s":[1,2,63,51,23,16,24,75],"v":[48,11,11,15,20,40,56,53]}],
    c30: [{"g":[162,116,66,154,112,72,167,145,121,167,164,159,160,163,161,164,169,163,197,201,189,194,198,188,168,118,59,167,121,69,158,131,102,158,128,101,170,152,137,151,141,136,169,165,159,174,172,165,135,108,70,119,87,56,104,85,73,102,82,69,142,116,89,146,119,94,163,141,120,155,131,113,116,108,90,158,132,101,133,96,65,97,69,54,131,94,58,112,77,57,106,80,66,162,126,93,122,92,64,96,79,65,77,59,48,96,77,63,123,104,77,120,87,68,92,66,58,98,74,62,145,92,46,118,75,41,92,58,36,100,66,46,136,96,66,146,99,64,134,89,57,148,110,79,161,106,55,173,108,49,169,104,42,119,73,36,109,82,65,80,63,52,142,107,74,178,123,70,143,89,45,169,104,45,182,123,58,189,124,54,162,107,50,142,106,70,173,121,68,180,129,74],"h":[5,155,91,3,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[41,28,30,32,43,60,19,1],"v":[1,11,35,36,75,67,30,1]}],
    c32: [{"g":[86,63,48,101,76,61,116,89,70,115,84,64,134,97,73,112,82,64,129,102,81,102,84,66,20,18,17,66,55,48,81,73,67,50,45,45,57,52,53,57,55,54,108,95,84,44,50,51,92,83,82,96,88,84,103,100,85,73,75,67,67,75,72,112,116,93,120,114,91,112,112,87,93,95,84,118,114,107,114,130,150,93,120,150,92,113,128,112,132,113,128,127,101,123,140,109,65,81,76,92,93,94,94,117,147,113,135,167,139,150,168,133,149,141,119,121,94,126,149,103,41,69,69,72,80,87,100,108,119,87,99,115,74,95,122,104,127,144,103,110,101,82,114,105,53,72,84,82,72,73,86,99,115,82,104,122,89,127,165,87,111,125,85,86,86,90,108,115,58,44,37,50,36,36,73,90,115,98,114,147,79,118,174,64,68,88,63,54,56,60,63,75],"h":[7,68,12,2,3,16,6,2,2,2,5,6,10,22,86,6,1,0,0,0,0,0,0,1],"s":[47,73,64,38,25,4,3,0],"v":[14,41,40,69,49,31,11,0]}],
    c37: [{"g":[196,186,130,215,173,140,180,107,80,77,58,40,54,43,40,48,40,39,42,37,36,38,34,33,210,136,57,207,132,34,208,93,38,149,121,54,75,59,39,77,62,46,96,79,59,99,80,59,181,135,56,150,123,43,161,127,51,147,108,46,121,81,31,98,71,38,90,70,45,78,61,40,185,131,46,132,99,43,144,109,47,201,136,39,166,105,34,162,109,51,118,106,99,40,37,34,156,87,23,197,130,34,208,147,48,210,150,63,168,128,72,163,140,78,186,159,121,153,132,115,177,133,88,211,176,125,178,143,89,190,164,132,171,147,121,137,117,103,169,169,165,155,165,174,161,118,83,117,85,59,161,155,149,200,191,177,134,120,115,124,93,72,137,149,166,142,158,173,154,118,83,161,122,87,134,111,94,111,93,79,131,102,71,167,131,89,99,72,50,86,59,43],"h":[7,52,152,19,3,0,0,0,0,0,0,0,0,5,3,1,0,0,0,0,0,0,0,12],"s":[23,32,27,57,37,42,17,21],"v":[3,37,27,24,42,46,47,29]}],
    c38: [{"g":[88,102,129,59,63,71,94,92,92,92,97,104,79,83,88,74,64,58,86,75,66,101,87,74,93,108,135,88,95,108,123,120,121,93,101,108,69,77,80,87,73,58,118,94,69,146,104,55,80,81,88,104,114,131,146,142,144,121,139,128,78,94,82,115,121,110,113,111,111,71,67,67,67,63,64,98,93,87,104,90,76,96,94,88,107,107,101,108,103,96,128,120,122,109,98,95,43,37,38,61,55,45,89,82,68,103,95,80,136,122,105,144,127,112,108,100,98,124,110,104,158,127,89,134,111,94,131,119,112,141,128,118,207,182,153,162,147,134,107,98,93,130,118,110,141,112,78,120,104,90,116,104,98,113,102,96,118,105,98,115,104,97,103,94,88,90,82,78,101,83,64,107,94,85,109,97,87,110,98,90,111,100,93,112,102,95,112,102,96,104,93,87],"h":[4,81,106,5,2,3,2,1,1,1,1,0,1,8,35,4,1,0,0,0,1,0,0,0],"s":[52,132,49,17,2,2,1,0],"v":[9,35,38,88,49,18,7,11]}],
    c39: [{"g":[148,161,166,159,180,201,163,178,187,154,167,172,158,170,176,163,173,172,163,167,156,161,170,160,151,167,173,163,189,211,166,184,195,162,182,194,164,189,209,165,182,195,166,168,159,166,173,170,150,165,170,158,181,200,160,177,187,147,169,184,139,167,191,140,166,188,152,168,170,144,172,175,145,162,167,146,173,192,150,172,182,143,168,181,139,169,185,135,164,180,157,171,168,134,158,153,150,163,162,158,177,182,155,170,163,151,172,172,154,178,183,141,159,152,178,180,168,184,188,180,152,169,167,139,159,151,137,149,138,139,156,149,145,167,162,145,162,154,178,187,174,181,192,183,170,173,164,190,192,184,179,180,170,196,202,193,181,199,190,176,184,175,154,149,131,166,160,145,173,173,161,188,189,182,180,178,165,157,154,136,146,139,121,179,176,164,185,180,166,185,180,164],"h":[0,0,14,28,4,0,1,1,2,2,4,6,20,156,17,0,0,0,0,0,0,0,0,0],"s":[102,120,32,1,0,0,0,0],"v":[0,0,1,13,46,89,100,6]}],
    c40: [{"g":[38,29,21,83,64,51,101,79,64,77,62,52,54,45,38,81,68,57,84,68,56,52,40,31,22,17,12,28,18,12,38,21,14,42,28,20,61,50,40,38,30,23,58,45,34,67,52,41,59,48,37,59,46,35,56,41,31,59,45,34,56,44,35,56,45,36,58,47,37,56,49,32,134,129,119,108,104,98,140,142,142,129,114,105,142,141,141,127,128,126,167,171,171,171,169,158,165,150,132,149,142,131,188,190,188,136,137,139,134,141,148,144,147,149,180,193,199,180,189,187,30,28,21,88,74,55,102,84,70,41,39,38,22,20,20,121,105,79,155,135,103,120,108,95,42,35,33,70,65,64,32,25,24,28,22,22,15,9,7,39,38,40,58,55,56,52,48,50,42,38,37,43,39,38,49,46,49,60,53,55,37,27,25,51,47,53,62,60,68,61,56,61],"h":[10,136,63,8,3,0,0,0,0,0,0,0,1,22,4,2,1,0,0,0,0,1,1,3],"s":[54,36,69,52,27,15,2,0],"v":[57,80,41,17,11,16,20,15]}],
    c41: [{"g":[61,62,75,83,66,45,140,115,78,133,110,77,100,84,61,120,104,81,76,64,51,35,30,19,22,20,22,27,24,25,112,113,112,85,113,110,75,79,85,8,9,13,10,10,11,54,36,10,48,51,66,18,19,30,56,60,65,60,66,72,39,42,48,6,8,10,24,14,11,62,25,16,7,8,8,33,30,26,56,56,55,45,45,44,45,44,42,62,63,62,64,67,65,33,36,33,22,15,9,99,76,64,130,116,111,148,127,111,145,125,109,161,138,115,156,157,159,70,75,71,38,15,8,124,77,53,149,138,110,177,151,110,132,109,78,142,126,100,149,144,129,25,22,16,52,45,38,69,65,43,187,161,79,114,92,62,59,46,39,72,58,52,129,120,99,47,41,34,77,71,60,73,66,36,185,158,64,105,93,73,86,80,67,76,69,57,117,113,95,57,51,36],"h":[23,48,125,30,5,2,0,0,1,0,1,4,0,1,7,6,2,0,0,0,0,0,1,0],"s":[39,43,58,50,25,19,14,9],"v":[87,42,27,25,26,26,13,10]}],
    c42: [{"g":[140,140,136,133,130,119,199,189,162,138,141,137,122,129,133,133,142,150,126,142,156,155,167,176,175,176,167,190,189,175,197,194,172,127,132,132,142,151,154,158,166,170,165,170,172,175,187,191,185,189,190,184,191,191,179,180,175,157,161,159,107,114,110,156,165,167,139,157,170,143,158,165,150,154,156,189,195,198,160,162,158,126,128,119,72,81,68,106,117,111,117,135,144,86,102,100,138,130,118,150,147,137,117,111,97,74,73,61,67,72,59,47,54,43,66,68,59,64,53,38,115,112,103,117,116,109,105,101,89,100,97,87,89,86,78,87,84,76,72,70,61,73,54,35,112,108,98,116,113,102,118,113,100,97,92,81,89,83,73,89,83,72,87,83,73,83,70,54,162,154,142,160,152,140,161,152,139,156,146,133,150,138,124,141,129,114,131,119,105,101,83,63],"h":[0,24,126,27,3,3,4,2,3,2,2,2,3,45,8,0,0,0,0,0,0,0,0,0],"s":[123,98,16,8,7,2,0,0],"v":[3,23,36,50,57,57,23,6]}],
    c43: [{"g":[29,6,3,16,2,2,29,17,14,62,74,107,67,81,115,67,82,118,67,85,123,59,74,112,40,17,7,25,8,4,33,21,17,107,115,149,109,113,147,94,102,139,88,106,144,86,109,146,67,49,32,54,39,29,32,18,14,47,52,70,46,48,64,80,81,106,96,96,123,102,107,138,90,69,46,51,34,20,32,16,11,27,17,19,27,17,19,26,20,23,42,38,44,78,72,79,102,77,51,50,33,20,57,49,46,67,48,34,37,32,34,46,30,19,34,24,9,82,53,19,64,37,17,58,35,14,64,44,16,89,59,25,75,55,30,73,45,18,76,53,11,79,49,9,56,25,9,86,60,35,101,75,48,104,59,18,110,67,25,134,85,32,115,72,16,122,75,19,96,68,45,148,117,86,111,88,66,68,43,22,113,74,32,72,44,20,158,113,47,104,60,16],"h":[12,72,106,2,0,0,0,0,0,0,0,0,0,2,39,15,4,2,0,0,0,0,0,1],"s":[5,21,28,47,30,29,43,52],"v":[38,79,35,41,47,9,4,2]}],
    c44: [{"g":[181,151,109,149,124,90,171,145,108,121,106,89,155,149,140,168,156,139,165,149,126,186,160,122,142,118,92,135,115,99,133,108,86,95,77,64,136,122,105,143,132,116,115,97,76,171,145,101,159,138,110,183,182,173,178,159,125,119,97,74,145,115,77,149,130,104,113,99,86,157,135,98,166,144,117,160,152,145,154,144,137,110,88,69,118,96,68,145,127,103,89,74,63,170,162,148,147,133,114,163,162,155,161,144,118,95,91,94,97,94,92,87,85,84,114,101,92,190,188,186,154,136,107,133,130,125,96,83,66,100,83,71,140,134,130,130,128,128,94,80,77,147,152,158,142,125,107,116,91,73,132,108,92,128,110,102,159,165,178,157,159,166,125,122,127,85,70,69,158,152,140,102,90,77,146,152,165,117,120,131,152,157,169,148,147,152,145,139,137,107,97,95],"h":[6,57,174,1,0,0,0,0,0,0,0,0,0,2,13,1,0,0,0,0,0,0,0,0],"s":[70,63,54,50,15,4,0,0],"v":[3,13,31,35,73,73,23,4]}],
    c45: [{"g":[182,185,181,179,182,180,169,171,170,190,194,192,191,196,192,181,191,190,180,193,192,165,178,178,143,161,155,141,166,166,134,156,158,153,179,178,147,177,177,150,180,181,151,181,184,132,147,150,136,148,148,120,128,134,128,113,118,126,111,113,65,62,78,93,93,106,37,38,52,90,55,45,64,61,71,46,41,53,92,35,35,77,35,39,66,52,61,69,65,76,70,65,70,96,84,83,61,58,61,107,104,105,139,134,133,173,168,165,132,109,108,147,141,145,132,129,130,159,157,155,108,105,107,136,135,138,188,193,193,169,161,159,66,46,52,102,91,95,137,124,120,141,133,129,149,113,97,139,94,82,178,114,89,165,102,76,59,43,46,107,77,70,159,110,87,146,129,120,168,80,36,159,78,41,167,81,40,198,107,62,116,43,21,153,71,44,182,90,46,159,89,51],"h":[38,154,0,0,0,0,0,0,0,0,2,9,14,3,1,2,5,3,2,1,1,2,3,13],"s":[97,60,31,12,17,17,17,3],"v":[2,39,31,27,33,67,55,2]}],
    c46: [{"g":[245,246,247,223,224,222,197,194,189,146,133,116,106,95,84,79,63,46,73,56,39,127,93,56,245,246,247,238,239,239,242,244,244,203,196,188,233,238,239,226,222,212,166,146,126,104,69,46,212,214,213,202,203,201,211,211,207,190,183,170,199,197,187,223,220,204,201,176,152,181,126,85,120,112,94,143,134,102,162,141,117,183,161,137,123,101,82,134,102,79,116,85,65,134,104,81,128,85,61,150,118,100,118,99,87,94,64,45,80,66,55,102,85,70,134,102,78,107,68,42,78,62,49,84,66,52,91,78,64,103,89,74,128,116,104,185,162,138,165,140,116,133,92,64,104,93,81,120,105,87,129,111,91,161,140,119,187,184,180,181,177,169,137,117,98,141,100,71,113,103,93,147,126,106,184,169,153,197,179,157,163,163,160,133,123,111,153,123,98,119,82,56],"h":[1,160,86,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"s":[74,53,53,35,22,13,6,0],"v":[0,14,34,54,40,31,31,50]}],
    c56: [{"g":[200,188,184,186,171,159,121,97,52,92,53,29,104,62,33,113,75,49,129,91,62,222,210,206,166,155,133,170,164,142,131,124,83,148,124,103,133,99,64,121,119,60,119,103,84,232,222,219,142,138,106,222,213,213,167,155,147,140,130,83,210,196,177,204,195,174,199,185,177,235,225,224,122,109,94,205,198,199,142,137,133,118,89,74,161,141,112,175,165,143,201,195,184,233,223,222,130,113,101,195,188,187,136,128,125,110,99,92,158,136,120,143,133,111,178,174,170,229,219,219,149,136,132,169,154,147,158,142,132,151,140,134,157,148,144,136,131,133,186,179,176,220,211,210,143,133,129,149,137,133,126,117,113,148,129,117,112,95,85,129,122,122,192,181,177,209,199,195,143,131,126,146,135,132,114,107,106,112,99,91,99,83,73,99,92,88,170,149,137,177,163,157],"h":[7,156,29,29,29,1,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0],"s":[130,50,32,10,14,14,5,0],"v":[0,7,17,51,67,31,44,38]}, {"g":[97,93,83,125,120,112,104,97,77,108,82,67,182,143,130,108,86,85,91,75,78,90,74,77,93,86,72,87,82,67,73,68,52,104,77,62,167,134,122,133,122,125,114,104,109,100,87,92,86,81,64,94,89,69,85,80,57,110,85,69,134,105,96,193,187,196,182,185,198,174,177,192,100,94,76,109,102,81,90,79,67,131,112,103,121,105,101,215,210,215,213,206,212,213,207,214,86,78,60,96,85,68,172,159,154,215,206,206,137,125,122,210,205,208,201,199,206,210,206,214,146,135,125,220,209,209,216,208,209,183,172,168,172,160,156,160,149,143,193,185,184,203,198,204,198,186,183,205,195,195,149,139,128,96,83,77,136,120,113,163,151,144,181,171,166,181,171,167,176,160,156,148,131,125,125,109,101,130,118,116,147,138,136,150,140,134,160,149,143,184,171,164],"h":[38,113,39,28,17,0,0,0,0,0,0,0,0,0,2,1,0,0,0,0,0,0,2,17],"s":[126,68,35,17,8,1,0,0],"v":[0,13,49,36,42,42,60,13]}, {"g":[170,149,129,171,150,129,172,150,129,172,150,129,166,145,124,127,124,91,98,102,69,100,99,70,171,151,133,175,155,135,174,155,136,169,149,128,169,148,127,109,112,79,131,122,96,143,128,106,177,159,144,178,160,143,120,114,110,216,212,212,184,170,155,142,130,105,161,143,122,153,135,119,181,164,149,173,161,152,121,123,131,225,233,248,191,191,198,128,124,121,202,202,205,148,134,124,192,175,162,186,173,164,143,146,157,191,198,217,145,144,155,101,100,103,182,177,177,147,133,126,196,178,166,200,184,173,163,151,146,156,148,147,197,200,214,192,195,207,144,131,126,141,126,119,207,190,181,207,192,182,196,181,172,186,173,166,162,152,150,157,149,152,163,149,141,150,135,128,208,192,184,206,191,183,209,195,188,205,190,183,189,173,166,185,171,165,180,164,157,166,151,143],"h":[2,149,74,4,5,8,6,0,0,0,0,0,0,0,4,3,0,0,0,0,0,0,0,0],"s":[102,111,36,6,1,0,0,0],"v":[3,4,10,14,40,107,55,23]}],
    c57: [{"g":[165,158,157,167,163,162,171,166,167,176,169,172,180,171,177,181,171,179,183,174,182,184,177,184,157,150,148,159,155,154,164,158,160,164,158,161,168,162,168,173,167,174,176,170,178,179,171,179,149,141,139,150,145,144,150,145,144,143,138,141,150,146,150,158,152,157,163,158,165,167,162,168,137,130,124,158,147,139,157,145,145,141,126,143,147,138,131,141,132,125,151,142,140,152,143,142,191,175,160,199,180,151,192,180,163,136,125,120,156,141,134,138,121,110,169,158,153,168,155,146,215,197,182,228,209,182,195,188,175,159,144,139,126,100,97,89,74,77,91,87,90,164,151,145,220,204,198,223,208,202,226,211,203,199,185,180,203,186,181,163,135,138,124,119,126,161,150,147,227,212,206,230,215,210,230,215,210,228,213,208,225,209,206,223,206,202,219,201,196,212,194,188],"h":[33,95,86,5,0,0,0,0,0,0,0,0,0,0,0,2,2,0,7,4,1,1,2,17],"s":[197,41,14,2,1,0,0,0],"v":[0,2,12,13,56,96,36,40]}],
    c58: [{"g":[147,151,159,183,182,187,188,187,190,192,191,195,198,197,201,194,195,201,192,192,201,187,190,204,132,137,147,129,130,136,124,125,129,124,125,128,125,126,132,125,126,132,124,125,134,123,126,138,136,145,162,119,125,134,105,109,118,102,103,107,105,106,110,100,101,107,122,122,132,121,126,140,109,117,132,101,108,117,51,53,58,28,28,25,164,149,131,160,142,136,147,142,152,111,117,133,125,128,134,146,141,130,203,179,148,202,188,161,177,158,146,202,179,174,149,148,160,119,124,138,175,168,160,161,156,148,164,161,149,171,169,162,171,157,141,180,161,143,180,179,182,184,183,192,206,195,180,191,181,166,183,179,168,184,177,164,176,162,152,174,161,155,205,200,197,200,195,194,227,215,196,206,195,178,230,217,199,230,217,199,228,215,196,225,214,199,222,213,202,214,206,197],"h":[17,36,115,20,1,0,0,0,0,0,0,0,0,0,53,10,0,0,0,0,0,0,0,3],"s":[158,80,12,3,1,0,0,0],"v":[6,4,5,29,70,54,50,37]}],
  };

  /* --- 카페 사진 출처 (assets/photo-sources.txt 기준 · 2026년 12월 11일 확인) ---
     직접 방문해 찍은 사진(assets/visit-01~27.jpg) 12곳은 '직접 촬영',
     나머지 34곳은 카카오맵 · 네이버 블로그 · 티스토리 블로그에 공개된 매장 사진입니다.
     상세 모달의 사진 출처 표시와 푸터 '사진 출처 보기' 모달이 이 표를 함께 씁니다. */
  var PHOTO_SOURCES = {
    'cafe-12.jpg': { place: '어반플랜트 합정', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/da5057a9a76e6fdcf7f68bcbf78ef9a9a188c46e' },
    'cafe-02.jpg': { place: '센트럴사이트 연남점', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/C5827D1AD46A410682A8EE3ED0588D03' },
    'cafe-07.jpg': { place: '카페공명 망원책빵', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/3EAFD91D1C7F44A1B013867DFDDACC73' },
    'cafe-17.jpg': { place: '커피볶는여자', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/1616e16ba4e4fe69bc736e09db911195a69b730b' },
    'cafe-01.jpg': { place: '센터커피 서울숲점', site: '티스토리 블로그', url: 'https://now-only-now.tistory.com/459', url2: 'https://quack.tistory.com' },
    'cafe-13.jpg': { place: '성수동대림창고갤러리', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/0418479efe297e2fd824fbac8d63202fd9b0efd3' },
    'cafe-04.jpg': { place: '어니언 성수', site: '네이버 블로그', url: 'https://postfiles.pstatic.net/MjAyNjExMjhfMTI4/MDAxNzk1ODUyNzU3NDg4.rDx4u4_6ghkBpgOPYMIWxcejcY60OCxaS3ZEpo0JYtcg.C4UYjvFO8ZWxmDOHeKUeLZRiZRuDaNLzUpqrRzVMrcUg.JPEG/IMG_4884.jpeg' },
    'cafe-03.jpg': { place: '까치화방플라워마켓 강남점', site: '네이버 블로그', url: 'https://postfiles.pstatic.net/MjAyNjEwMjRfNyAg/MDAxNzkyODM2NjEwOTUy.WwO_48au7x1PnBbQgJ2NUi4Wob9KPyMoTwXap1UCWx4g.-5DCNOSIopX850iAsMqbouNIoo8ZF3g7-2aEhfYtmr4g.JPEG/SE-e13c8620-95f0-4cc5-b9ee-39af74b5bc94.jpg' },
    'cafe-09.jpg': { place: '기욤 청담점', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/7866c3229faf2cf0fd5f704250e87870214f816f' },
    'cafe-10.jpg': { place: '정이있는차', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/413129a98b9ac7b328416e1a1e1950662a029081' },
    'cafe-05.jpg': { place: '나무사이로', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/EFBAC7475A3440508727B606E715863C' },
    'cafe-16.jpg': { place: '마일스톤 커피 한남', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/897feab8e55a147995800e16fa8f993a4831e9f0' },
    'cafe-06.jpg': { place: '타자기', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/8C6F595241C343898C699EBA05BF4928' },
    'cafe-18.jpg': { place: '카페랄로 판교점', site: '네이버 블로그', url: 'https://postfiles.pstatic.net/MjAyNjEyMDhfNTQg/MDAxNzk2NjYxMTY5ODk0.ev_PR8TkrJKHzbWKqNROM0Gcfwm2z5_DjBDekza-7f4g.3s-UC0Y2Y-3CmJIvn108rGa2_IEl5FMGACpod3Q8YLQg.JPEG/22_20261207_102551.jpg' },
    'cafe-19.jpg': { place: '플링크 판교점', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/63A70FB20AB0489AA029358965F2B2A6' },
    'cafe-20.jpg': { place: '경안당', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/d450bc85ca088f03d738ac9077ed186e30b1c97f' },
    'cafe-21.jpg': { place: '파르코니도', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/00a9759a4ea31790fe2e00b93efe375f5d99c086' },
    'cafe-22.jpg': { place: '테라로사 서종점', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/7a685e35af3070612cf84f12fb5b2ee0e0b98157' },
    'cafe-23.jpg': { place: '스탠다드 스퀘어', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/b259ab6c4248df392f9f7ac5923e045fa5a8a50d' },
    'cafe-24.jpg': { place: '카페꼼마 송도점', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/fb7190b633f4f61fe0df9e39cec84232d0a12cfc' },
    'cafe-25.jpg': { place: '팟알', site: '네이버 블로그', url: 'https://postfiles.pstatic.net/MjAyNjEyMDZfMTA0/MDAxNzk2NTE4MzYyODI0.Eg8YKqvFggDd53XvptcQBk_Rhptp5AWStlif0RZdsZ4g.kC1fhrD9K8lp0AeQRA6OwgBnzoUpIYnGG97KxmOGoNkg.JPEG/IMG%EF%BC%BF4328.JPG' },
    'cafe-33.jpg': { place: '보사노바 커피로스터스 강릉점', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/db54ac6c5c7b06d47dfa8bda8028a1078030e76d' },
    'cafe-30.jpg': { place: '고은당', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/81b53f1c9b6290484a2f03c18156a06a8005f9b1' },
    'cafe-32.jpg': { place: '온더기와', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/14bd027a076eea40046b1c649aeb62a857e0983b' },
    'cafe-37.jpg': { place: '목련을부탁해', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/290450313bc924df494c37f760da343081b59f9f' },
    'cafe-38.jpg': { place: '담양밤부리', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/4e90570b25358c5c3c16da7902a73edcd78e3b90' },
    'cafe-39.jpg': { place: '모이핀 오션점', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/6988BCF66F824A7E94A22B29A3810519' },
    'cafe-40.jpg': { place: '워킹홀리데이', site: '네이버 블로그', url: 'https://postfiles.pstatic.net/MjAyNjEyMDJfMTU4/MDAxNzk2MjIwNTkyODc3.gsGM1gRCK9PDI6XyNhLuvZml1rrKmLqt7WjZNhd0wpIg.zKwK4DOe8IYZSwe4BiKni1dyIKNZ_FiGPSLBdP5INCYg.JPEG/IMG%EF%BC%BF5056.JPG' },
    'cafe-41.jpg': { place: '모모후 전포', site: '네이버 블로그', url: 'https://m.blog.naver.com/flos_davi/223711951696' },
    'cafe-42.jpg': { place: '랑데자뷰 대구동성로점', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/82c6aa34c2678a9f7a4a02db0f1df2103cd9325f' },
    'cafe-43.jpg': { place: '청수당 경주', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/AE1691FBA3F4485FA4C4EECEEE51CCA1' },
    'cafe-44.jpg': { place: '오마모리 경주', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/9a13405ee66b928ba8f07aceeba61a7bef8f9954' },
    'cafe-45.jpg': { place: '제주봄날', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/4B924F4DF9374F1292AEC7FE0916F357' },
    'cafe-46.jpg': { place: '프릳츠 제주성산점', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/EEFB3B975F924FC7B059C95431C4CA5C' },
  };

  /* --- 카페별 취향 태그(분위기 · 함께 가는 사람)와 메뉴 ---
     기본 정보(CAFES)에 이어 붙입니다. 메뉴 첫 항목이 대표 메뉴입니다. */
  var CAFE_TASTE = {
    c56: { moods: ["wood", "terrace"], companions: ["solo", "duo"] },
    c57: { moods: ["sunlit", "modern"], companions: ["duo", "solo"] },
    c58: { moods: ["modern", "sunlit"], companions: ["solo", "duo"] },
    c12: { moods: ["wood", "terrace"], companions: ["solo", "duo"] },
    c2: { moods: ["modern", "quiet"], companions: ["solo", "group"] },
    c48: { moods: ["sunlit", "modern"], companions: ["duo", "group"] },
    c49: { moods: ["europe", "vintage"], companions: ["duo"] },
    c6: { moods: ["quiet", "wood"], companions: ["solo", "duo"] },
    c17: { moods: ["wood", "quiet"], companions: ["solo", "duo"] },
    c1: { moods: ["sunlit", "terrace"], companions: ["duo"] },
    c13: { moods: ["vintage", "wood"], companions: ["duo", "group"] },
    c7: { moods: ["vintage", "modern"], companions: ["duo", "group"] },
    c3: { moods: ["europe", "sunlit"], companions: ["duo", "group"] },
    c9: { moods: ["europe", "modern"], companions: ["duo", "group"] },
    c10: { moods: ["hanok", "quiet"], companions: ["solo", "duo"] },
    c4: { moods: ["hanok", "quiet"], companions: ["solo", "duo"] },
    c16: { moods: ["modern", "quiet"], companions: ["solo"] },
    c5: { moods: ["vintage", "terrace"], companions: ["duo"] },
    c47: { moods: ["sunlit", "modern"], companions: ["duo", "group"] },
    c18: { moods: ["sunlit", "ocean"], companions: ["duo", "group"] },
    c19: { moods: ["modern", "quiet"], companions: ["solo", "group"] },
    c20: { moods: ["hanok", "vintage"], companions: ["solo", "duo"] },
    c21: { moods: ["terrace", "sunlit"], companions: ["duo", "group"] },
    c22: { moods: ["ocean", "wood"], companions: ["solo", "duo", "group"] },
    c23: { moods: ["modern", "sunlit"], companions: ["duo", "group"] },
    c24: { moods: ["quiet", "modern"], companions: ["solo"] },
    c50: { moods: ["sunlit", "europe"], companions: ["duo", "group"] },
    c25: { moods: ["japan", "vintage"], companions: ["solo", "duo"] },
    c33: { moods: ["ocean", "terrace"], companions: ["duo", "group"] },
    c55: { moods: ["ocean", "sunlit"], companions: ["solo", "duo", "group"] },
    c51: { moods: ["modern", "sunlit"], companions: ["duo"] },
    c52: { moods: ["vintage", "europe"], companions: ["duo", "group"] },
    c53: { moods: ["wood", "vintage"], companions: ["duo"] },
    c54: { moods: ["modern", "quiet"], companions: ["duo", "group"] },
    c30: { moods: ["hanok", "quiet"], companions: ["solo", "duo"] },
    c32: { moods: ["hanok", "sunlit"], companions: ["duo", "group"] },
    c37: { moods: ["hanok", "quiet"], companions: ["solo", "duo"] },
    c38: { moods: ["ocean", "wood"], companions: ["duo", "group"] },
    c39: { moods: ["ocean", "terrace"], companions: ["duo", "group"] },
    c40: { moods: ["ocean", "sunlit"], companions: ["duo", "group"] },
    c41: { moods: ["japan", "vintage"], companions: ["solo", "duo"] },
    c42: { moods: ["europe", "vintage"], companions: ["duo", "group"] },
    c43: { moods: ["hanok", "japan"], companions: ["duo", "group"] },
    c44: { moods: ["japan", "hanok"], companions: ["duo", "group"] },
    c45: { moods: ["ocean", "sunlit"], companions: ["duo", "group"] },
    c46: { moods: ["ocean", "modern"], companions: ["duo", "group"] }
  };

  var CAFE_MENU = {
    c56: [{ name: '기본 수플레', price: 15000, photo: 'cake' }, { name: '브라운치즈 수플레', price: 16000, photo: 'cake' }, { name: '딸기 수플레', price: 18000, photo: 'cake' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '카페라떼', price: 5500, photo: 'latte' }, { name: '딸기 라떼', price: 6500, photo: 'latte' }],
    c57: [{ name: '두쫀쿠 (두바이 쫀득쿠키)', price: 6500, photo: 'cookie' }, { name: '키티 휘낭시에', price: 3800, photo: 'cookie' }, { name: '키티 마들렌', price: 4200, photo: 'cake' }, { name: '키티 초코라떼', price: 6500, photo: 'latte' }, { name: '딸기 파르페', price: 9500, photo: 'parfait' }, { name: '아메리카노', price: 5000, photo: 'americano' }],
    c58: [{ name: '멜로 파르페', price: 8900, photo: 'parfait' }, { name: '떠먹는 케이크 (골드키위 생크림)', price: 8900, photo: 'cake' }, { name: '고양이 푸딩', price: 6500, photo: 'pudding' }, { name: '말차라떼', price: 6500, photo: 'latte' }, { name: '딸기라떼', price: 7500, photo: 'latte' }, { name: '명란 토스트', price: 7900, photo: 'brunch' }],
    c12: [{ name: '아메리카노', price: 5000, photo: 'americano' }, { name: '카페라떼', price: 5500, photo: 'latte' }, { name: '어반 오믈렛', price: 15800, photo: 'brunch' }, { name: '말차 티라미수', price: 8500, photo: 'cake' }, { name: '플랫화이트', price: 6000, photo: 'latte' }, { name: '버섯 크림 수프', price: 9000, photo: 'brunch' }],
    c2: [{ name: '아메리카노', price: 5000, photo: 'americano' }, { name: '카페라떼', price: 5500, photo: 'latte' }, { name: '콜드브루 바닐라크림', price: 7500, photo: 'americano' }, { name: '클래식 티라미수', price: 8500, photo: 'cake' }, { name: '스페셜티 핸드드립', price: 7000, photo: 'americano' }, { name: '크루아상', price: 4500, photo: 'croissant' }],
    c48: [{ name: '시나모롤 아메리카노', price: 5500, photo: 'americano' }, { name: '시나모롤 피치소다', price: 8500, photo: 'ade' }, { name: '시나모롤 컵케이크', price: 8000, photo: 'cake' }, { name: '시나모롤 와플', price: 13000, photo: 'cake' }, { name: '시나모롤 밀크티', price: 8500, photo: 'milktea' }, { name: '시나모롤 파르페', price: 9500, photo: 'parfait' }],
    c49: [{ name: '애프터눈티 세트', price: 60000, photo: 'parfait' }, { name: '오이 샌드위치', price: 15000, photo: 'brunch' }, { name: '마리아쥬 프레르 티', price: 13000, photo: 'tea' }, { name: '스콘 세트', price: 12000, photo: 'croissant' }, { name: '얼그레이 밀크티', price: 9000, photo: 'milktea' }, { name: '딸기 타르트', price: 11000, photo: 'cake' }],
    c6: [{ name: '공명라떼', price: 6500, photo: 'latte' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '고메버터 소금빵', price: 3400, photo: 'saltbread' }, { name: '무화과 휘낭시에', price: 3600, photo: 'cookie' }, { name: '핸드드립 커피', price: 6000, photo: 'americano' }, { name: '버터 스콘', price: 4500, photo: 'croissant' }],
    c17: [{ name: '커볶라떼', price: 6000, photo: 'latte' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '서리테', price: 6500, photo: 'tea' }, { name: '항아리 티라미수', price: 8500, photo: 'cake' }, { name: '콜드브루', price: 6000, photo: 'americano' }, { name: '치즈케이크', price: 7500, photo: 'cheesecake' }],
    c1: [{ name: '스윗라떼', price: 6000, photo: 'latte' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '쑥라떼', price: 6500, photo: 'latte' }, { name: '바스크 치즈케이크', price: 8000, photo: 'cheesecake' }, { name: '핸드드립', price: 6500, photo: 'americano' }, { name: '크루아상', price: 5000, photo: 'croissant' }],
    c13: [{ name: '딸기 생크림 케이크', price: 9000, photo: 'cake' }, { name: '아메리카노', price: 6500, photo: 'americano' }, { name: '카페라떼', price: 7200, photo: 'latte' }, { name: '크루아상 딸기생크림', price: 9900, photo: 'croissant' }, { name: '딸기 라떼', price: 7500, photo: 'latte' }, { name: '바스크 치즈케이크', price: 8500, photo: 'cheesecake' }],
    c7: [{ name: '팡도르', price: 6000, photo: 'saltbread' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '앙버터', price: 5500, photo: 'saltbread' }, { name: '소금빵', price: 3000, photo: 'saltbread' }, { name: '버터 크루아상', price: 6000, photo: 'croissant' }, { name: '얼그레이 티', price: 6000, photo: 'tea' }],
    c3: [{ name: '딸기 생크림 케이크(조각)', price: 8800, photo: 'cake' }, { name: '아메리카노', price: 4800, photo: 'americano' }, { name: '까치 라떼', price: 6300, photo: 'latte' }, { name: '까치 케이크 세트', price: 12000, photo: 'cake' }, { name: '플라워 티', price: 8000, photo: 'tea' }],
    c9: [{ name: '밀페이로얄', price: 14900, photo: 'cake' }, { name: '아메리카노', price: 8000, photo: 'americano' }, { name: '에끌레어', price: 8900, photo: 'cake' }, { name: '마카롱', price: 3900, photo: 'cookie' }, { name: '카페라떼', price: 8000, photo: 'latte' }, { name: '딸기 타르트', price: 9500, photo: 'cake' }],
    c10: [{ name: '떡카스테라 한과세트', price: 10000, photo: 'cookie' }, { name: '커피', price: 5000, photo: 'americano' }, { name: '반건시 수정과', price: 11000, photo: 'tea' }, { name: '우유 팥빙수', price: 13000, photo: 'bingsu' }, { name: '대추차', price: 7000, photo: 'tea' }, { name: '인절미 케이크', price: 8000, photo: 'cake' }],
    c4: [{ name: '아메리카노', price: 5300, photo: 'americano' }, { name: '라떼', price: 6000, photo: 'latte' }, { name: '아마레또 라떼', price: 7800, photo: 'latte' }, { name: '브라우니 쿠키', price: 5700, photo: 'cookie' }, { name: '핸드드립', price: 6000, photo: 'americano' }, { name: '버터 쿠키', price: 4000, photo: 'cookie' }],
    c16: [{ name: '플랫화이트', price: 5800, photo: 'latte' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '바스크 치즈케이크', price: 6800, photo: 'cheesecake' }, { name: '수제 마스카포네 티라미수', price: 8500, photo: 'cake' }, { name: '핸드드립', price: 6500, photo: 'americano' }, { name: '크루아상', price: 5500, photo: 'croissant' }],
    c5: [{ name: '초코타자기', price: 6500, photo: 'latte' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '바나나브레드', price: 7000, photo: 'cake' }, { name: '팬지에이드', price: 7500, photo: 'ade' }, { name: '바닐라 라떼', price: 6500, photo: 'latte' }, { name: '스콘', price: 5500, photo: 'croissant' }],
    c47: [{ name: '셔벗 애플 티 에이드', price: 8500, photo: 'ade' }, { name: '헬로키티 애플 젤리소다', price: 8500, photo: 'ade' }, { name: '애플 크럼 딸기 블렌디드', price: 8500, photo: 'smoothie' }, { name: '키티 딸기 라떼', price: 8500, photo: 'latte' }, { name: '키티 파르페', price: 9500, photo: 'parfait' }, { name: '키티 마카롱 세트', price: 9000, photo: 'cookie' }],
    c18: [{ name: '카페라떼', price: 7500, photo: 'latte' }, { name: '아메리카노', price: 7000, photo: 'americano' }, { name: '랄로콤보(샌드+수프)', price: 19500, photo: 'brunch' }, { name: '버섯크림피자', price: 25000, photo: 'brunch' }, { name: '아이스티', price: 6500, photo: 'tea' }, { name: '크루아상', price: 5500, photo: 'croissant' }],
    c19: [{ name: '크로아상', price: 4700, photo: 'croissant' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '뺑오쇼콜라', price: 5000, photo: 'croissant' }, { name: '에그타르트', price: 3800, photo: 'cake' }, { name: '카페라떼', price: 5500, photo: 'latte' }, { name: '소금빵', price: 3500, photo: 'saltbread' }],
    c20: [{ name: '홍차', price: 9000, photo: 'tea' }, { name: '커피', price: 6000, photo: 'americano' }, { name: '홍차 상차림', price: 13000, photo: 'tea' }, { name: '수제 디저트', price: 6000, photo: 'cookie' }, { name: '대추차', price: 9000, photo: 'tea' }, { name: '약과 세트', price: 8000, photo: 'cookie' }],
    c21: [{ name: '파르코슈페너', price: 5800, photo: 'latte' }, { name: '아메리카노', price: 5800, photo: 'americano' }, { name: '카페라떼', price: 6500, photo: 'latte' }, { name: '생딸기주스', price: 8500, photo: 'ade' }, { name: '아인슈페너', price: 6500, photo: 'latte' }, { name: '치즈케이크', price: 7500, photo: 'cheesecake' }],
    c22: [{ name: '아메리카노(HOT)', price: 5500, photo: 'americano' }, { name: '아메리카노(ICE)', price: 6000, photo: 'americano' }, { name: '까눌레', price: 3500, photo: 'croissant' }, { name: '퀸아망', price: 4500, photo: 'croissant' }, { name: '핸드드립', price: 7000, photo: 'americano' }, { name: '스콘', price: 4000, photo: 'croissant' }],
    c23: [{ name: '블랙슈페너', price: 6700, photo: 'latte' }, { name: '아메리카노', price: 5200, photo: 'americano' }, { name: '카페라떼', price: 5700, photo: 'latte' }, { name: '스쿱 케이크', price: 9800, photo: 'cake' }, { name: '플랫화이트', price: 6200, photo: 'latte' }, { name: '크로아상', price: 5000, photo: 'croissant' }],
    c24: [{ name: '너티 플레저', price: 7300, photo: 'latte' }, { name: '아이스 아메리카노', price: 6000, photo: 'americano' }, { name: '흑임자 크림 라떼', price: 7000, photo: 'latte' }, { name: '아포카토 프레클', price: 7300, photo: 'latte' }, { name: '아메리카노', price: 6000, photo: 'americano' }, { name: '당근 케이크', price: 8000, photo: 'cake' }],
    c50: [{ name: '키티 파르페', price: 9800, photo: 'parfait' }, { name: '긍정토끼 말차갸또', price: 9000, photo: 'cake' }, { name: '에그타르트', price: 4800, photo: 'cake' }, { name: '아메리카노', price: 4000, photo: 'americano' }, { name: '토끼 라떼', price: 8000, photo: 'latte' }, { name: '딸기 케이크', price: 9000, photo: 'cake' }],
    c25: [{ name: '팥빙수', price: 8000, photo: 'bingsu' }, { name: '아메리카노+카스텔라', price: 6000, photo: 'americano' }, { name: '단팥죽', price: 8000, photo: 'pudding' }, { name: '나가사키 카스텔라', price: 4000, photo: 'cake' }, { name: '녹차', price: 6000, photo: 'tea' }, { name: '미숫가루', price: 7000, photo: 'latte' }],
    c33: [{ name: '아메리카노', price: 5500, photo: 'americano' }, { name: '카페라떼', price: 5800, photo: 'latte' }, { name: '핸드드립 커피', price: 6500, photo: 'americano' }, { name: '상하목장 아이스크림', price: 5500, photo: 'parfait' }, { name: '콜드브루', price: 6000, photo: 'americano' }, { name: '치즈케이크', price: 7000, photo: 'cheesecake' }],
    c55: [{ name: '어스17 아인슈페너', price: 7500, photo: 'latte' }, { name: '어스17 말차 아인슈페너', price: 8000, photo: 'matcha' }, { name: '딸기라떼', price: 8000, photo: 'latte' }, { name: '아메리카노', price: 6500, photo: 'americano' }, { name: '치즈케이크', price: 8000, photo: 'cheesecake' }],
    c51: [{ name: '꿈돌이 크이케', price: 13500, photo: 'cake' }, { name: '여름말랑소다', price: 7900, photo: 'ade' }, { name: '미뉴브커피', price: 7000, photo: 'americano' }, { name: '아이스 아메리카노', price: 5000, photo: 'americano' }, { name: '딸기 라떼', price: 7500, photo: 'latte' }, { name: '케이크', price: 8500, photo: 'cake' }],
    c52: [{ name: '메론파르페', price: 10900, photo: 'parfait' }, { name: '뉴 젤리소다', price: 7000, photo: 'ade' }, { name: '메론소다', price: 6000, photo: 'ade' }, { name: '바나나스플릿', price: 8500, photo: 'parfait' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '생크림 케이크', price: 8000, photo: 'cake' }],
    c53: [{ name: '꿈돌이과일파르페', price: 9500, photo: 'parfait' }, { name: '꿈돌이코코아밤', price: 7500, photo: 'cake' }, { name: '카페라떼', price: 5000, photo: 'latte' }, { name: '레몬파이', price: 6500, photo: 'cake' }, { name: '아메리카노', price: 4500, photo: 'americano' }, { name: '치즈케이크', price: 6500, photo: 'cheesecake' }],
    c54: [{ name: '딸기 빙수', price: 13000, photo: 'bingsu' }, { name: '바스크 치즈케이크', price: 7000, photo: 'cheesecake' }, { name: '카페라떼', price: 4000, photo: 'latte' }, { name: '아메리카노', price: 3000, photo: 'americano' }, { name: '딸기 라떼', price: 6500, photo: 'latte' }, { name: '크로아상', price: 4500, photo: 'croissant' }],
    c30: [{ name: '드립커피', price: 5900, photo: 'americano' }, { name: '대추차', price: 7500, photo: 'tea' }, { name: '쌍화탕', price: 7500, photo: 'tea' }, { name: '옛날 쑥절미 와플', price: 8900, photo: 'cake' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '인절미 케이크', price: 8000, photo: 'cake' }],
    c32: [{ name: '쌍화차', price: 8000, photo: 'tea' }, { name: '아메리카노', price: 6000, photo: 'americano' }, { name: '에그베네딕트', price: 19000, photo: 'brunch' }, { name: '버섯 리조또', price: 23000, photo: 'brunch' }, { name: '대추차', price: 7000, photo: 'tea' }, { name: '크로아상', price: 6000, photo: 'croissant' }],
    c37: [{ name: '핸드드립커피', price: 5500, photo: 'americano' }, { name: '아메리카노', price: 4000, photo: 'americano' }, { name: '카페라떼', price: 4500, photo: 'latte' }, { name: '흑임자 케이크', price: 6000, photo: 'cake' }, { name: '녹차 라떼', price: 6000, photo: 'matcha' }, { name: '케이크', price: 7000, photo: 'cake' }],
    c38: [{ name: '죽녹원 죽염라떼', price: 7500, photo: 'latte' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '밤부에이드', price: 7500, photo: 'ade' }, { name: '수제생돈까스', price: 13000, photo: 'brunch' }, { name: '대나무 차', price: 7000, photo: 'tea' }, { name: '치즈케이크', price: 8000, photo: 'cheesecake' }],
    c39: [{ name: '코코 오션 망고', price: 9300, photo: 'smoothie' }, { name: '아메리카노', price: 7000, photo: 'americano' }, { name: '카페라떼', price: 8300, photo: 'latte' }, { name: '핀란드의 하루', price: 8300, photo: 'latte' }, { name: '아이스티', price: 7000, photo: 'tea' }, { name: '케이크', price: 9000, photo: 'cake' }],
    c40: [{ name: '연어 에그베네딕트', price: 19000, photo: 'brunch' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '프렌치토스트', price: 16000, photo: 'brunch' }, { name: '부라타 뽀모도로 파스타', price: 18000, photo: 'brunch' }, { name: '플랫화이트', price: 6500, photo: 'latte' }, { name: '크루아상', price: 6000, photo: 'croissant' }],
    c41: [{ name: '고양이 푸딩', price: 8000, photo: 'pudding' }, { name: '커스터드 푸딩', price: 6000, photo: 'pudding' }, { name: '미타라시 당고', price: 5000, photo: 'cookie' }, { name: '키리모찌 세트', price: 8000, photo: 'cookie' }, { name: '말차라떼', price: 7500, photo: 'matcha' }, { name: '딸기 파르페', price: 9000, photo: 'parfait' }],
    c42: [{ name: '랑데자뷰', price: 7000, photo: 'latte' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '땅콩크림크로플', price: 9300, photo: 'cake' }, { name: '두바이크로플', price: 11600, photo: 'cake' }, { name: '딸기 라떼', price: 7000, photo: 'latte' }, { name: '딸기 케이크', price: 9500, photo: 'cake' }],
    c43: [{ name: '말차크림우유', price: 7800, photo: 'matcha' }, { name: '아이스 아메리카노', price: 5500, photo: 'americano' }, { name: '수플레 카스텔라', price: 12000, photo: 'cake' }, { name: '프로마쥬 케이크', price: 9000, photo: 'cake' }, { name: '쑥 라떼', price: 7500, photo: 'latte' }, { name: '딸기 케이크', price: 9500, photo: 'cake' }],
    c44: [{ name: '말차빙수', price: 15000, photo: 'bingsu' }, { name: '말차당고세트', price: 8000, photo: 'cookie' }, { name: '말차라떼', price: 8000, photo: 'matcha' }, { name: '말차카스테라', price: 8000, photo: 'cake' }, { name: '말차 푸딩', price: 7000, photo: 'pudding' }, { name: '녹차 아이스크림', price: 6000, photo: 'parfait' }],
    c45: [{ name: '아메리카노', price: 5500, photo: 'americano' }, { name: '제주감귤밀크티', price: 6500, photo: 'milktea' }, { name: '당근케이크', price: 6500, photo: 'cake' }, { name: '우유 생크림 롤케이크', price: 6000, photo: 'cake' }, { name: '제주 유자차', price: 7000, photo: 'tea' }, { name: '딸기 케이크', price: 8000, photo: 'cake' }],
    c46: [{ name: '아메리카노', price: 6500, photo: 'americano' }, { name: '카페라떼', price: 7000, photo: 'latte' }, { name: '핸드드립', price: 7500, photo: 'americano' }, { name: '크루아상', price: 5500, photo: 'croissant' }, { name: '치즈케이크', price: 8000, photo: 'cheesecake' }, { name: '얼그레이', price: 6500, photo: 'tea' }],
  };

  /* 카페별 메뉴 카테고리 — 카페 찾기의 메뉴 카테고리 필터가 이 값을 씁니다.
     coffee: 커피 / tea: 차 / bakery: 베이커리 / dessert: 디저트 */
  var MENU_CATS = {
    c56: ['커피', '디저트'],
    c57: ['커피', '베이커리', '디저트'],
    c58: ['커피', '차', '디저트'],
    c12: ['커피', '차', '디저트'],
    c2: ['커피', '베이커리', '디저트'],
    c48: ['커피', '차', '디저트'],
    c49: ['차', '커피', '베이커리', '디저트'],
    c6: ['커피', '베이커리', '디저트'],
    c17: ['커피', '디저트'],
    c1: ['커피', '베이커리', '디저트'],
    c13: ['커피', '차', '베이커리', '디저트'],
    c7: ['커피', '차', '베이커리'],
    c3: ['커피', '차', '디저트'],
    c9: ['커피', '차', '디저트'],
    c10: ['차', '커피', '디저트'],
    c4: ['커피', '디저트'],
    c16: ['커피', '베이커리', '디저트'],
    c5: ['커피', '베이커리', '디저트'],
    c47: ['커피', '차', '디저트'],
    c18: ['커피', '차', '베이커리', '디저트'],
    c19: ['커피', '베이커리', '디저트'],
    c20: ['차', '디저트'],
    c21: ['커피', '디저트'],
    c22: ['커피', '베이커리'],
    c23: ['커피', '베이커리', '디저트'],
    c24: ['커피', '디저트'],
    c50: ['커피', '차', '디저트'],
    c25: ['차', '커피', '디저트'],
    c33: ['커피', '디저트'],
    c55: ['커피', '차', '디저트'],
    c51: ['커피', '차', '디저트'],
    c52: ['커피', '디저트'],
    c53: ['커피', '디저트'],
    c54: ['커피', '베이커리', '디저트'],
    c30: ['커피', '차', '디저트'],
    c32: ['커피', '차', '디저트'],
    c37: ['커피', '차', '디저트'],
    c38: ['커피', '차', '디저트'],
    c39: ['커피', '차', '디저트'],
    c40: ['커피', '베이커리', '디저트'],
    c41: ['커피', '차', '디저트'],
    c42: ['커피', '디저트'],
    c43: ['커피', '차', '디저트'],
    c44: ['차', '커피', '디저트'],
    c45: ['커피', '차', '디저트'],
    c46: ['커피', '차', '베이커리', '디저트'],
  };

  /* 메뉴 사진 — 위키미디어 공용에서 내려받아 640×640으로 줄인 공용 사진 7장
     메뉴 이름이 달라도 사진은 7장을 돌려 씁니다: 커피 · 라떼 · 말차 · 에이드 · 크루아상 · 케이크 · 파르페 */
  var MENU_PHOTOS = {
    americano: 'assets/menu-americano.jpg',
    latte: 'assets/menu-latte.jpg',
    matcha: 'assets/menu-matcha.jpg',
    ade: 'assets/menu-ade.jpg',
    tea: 'assets/menu-ade.jpg',
    croissant: 'assets/menu-croissant.jpg',
    saltbread: 'assets/menu-croissant.jpg',
    cake: 'assets/menu-cake.jpg',
    cheesecake: 'assets/menu-cake.jpg',
    parfait: 'assets/menu-parfait.jpg',
    pudding: 'assets/menu-parfait.jpg',
    cookie: 'assets/menu-croissant.jpg',
    bingsu: 'assets/menu-parfait.jpg',
    brunch: 'assets/menu-croissant.jpg',
    milktea: 'assets/menu-latte.jpg',
    smoothie: 'assets/menu-ade.jpg'
  };

  /* 메뉴 사진 출처 — 위키미디어 공용(Wikimedia Commons) 파일, 2026년 12월 11일 확인 */
  var MENU_SOURCES = {
    americano: { label: '아메리카노', file: 'menu-americano.jpg', fileTitle: 'A cup of Americano in Lano Coffee (Palembang, SS).jpg', license: 'CC BY-SA 4.0', artist: 'Firzafp', url: 'https://commons.wikimedia.org/wiki/File:A_cup_of_Americano_in_Lano_Coffee_(Palembang,_SS).jpg' },
    latte: { label: '카페라떼·밀크티', file: 'menu-latte.jpg', fileTitle: 'Caffe Latte cup.jpg', license: 'CC BY-SA 4.0', artist: 'Maksym Kozlenko', url: 'https://commons.wikimedia.org/wiki/File:Caffe_Latte_cup.jpg' },
    matcha: { label: '말차·녹차 라떼', file: 'menu-matcha.jpg', fileTitle: 'Matcha tea latte with rosetta latte art.jpg', license: 'CC BY-SA 4.0', artist: 'Irvan Ary Maulana', url: 'https://commons.wikimedia.org/wiki/File:Matcha_tea_latte_with_rosetta_latte_art.jpg' },
    ade: { label: '에이드·홍차·스무디', file: 'menu-ade.jpg', fileTitle: 'Basil lemonade (3609257528).jpg', license: 'CC BY-SA 2.0', artist: 'dana robinson from los angeles, ca, usa', url: 'https://commons.wikimedia.org/wiki/File:Basil_lemonade_(3609257528).jpg' },
    croissant: { label: '크루아상·소금빵·쿠키·브런치', file: 'menu-croissant.jpg', fileTitle: 'PLAIN CROISSANT.jpg', license: 'CC BY-SA 4.0', artist: 'DromoTetteh', url: 'https://commons.wikimedia.org/wiki/File:PLAIN_CROISSANT.jpg' },
    cake: { label: '케이크·치즈케이크', file: 'menu-cake.jpg', fileTitle: 'Strawberry cream cake - Rawlab 2025-08-31.jpg', license: 'CC0', artist: 'Andy Li', url: 'https://commons.wikimedia.org/wiki/File:Strawberry_cream_cake_-_Rawlab_2025-08-31.jpg' },
    parfait: { label: '파르페·푸딩·빙수', file: 'menu-parfait.jpg', fileTitle: 'Ice cream (9050893671).jpg', license: 'CC BY 2.0', artist: 'jonsson from Göteborg, Sweden', url: 'https://commons.wikimedia.org/wiki/File:Ice_cream_(9050893671).jpg' }
  };

  /* --- 인라인 SVG 대한민국 지도 (외부 지도 API·CDN 없음) ---
     통계청 2013 시도 경계(simplified)를 8개 권역으로 묶어 화면 좌표로 투영했습니다. */
  var MAP_VIEWBOX = '400 535';
  var MAP_AREAS = [
    { key: '서울', d: 'M174.3 108.2L176.3 105.6L177.2 103.4L178.4 104.7L180.8 106.1L182.7 105.8L184.7 104.3L184.7 102.6L185.6 99.5L188.3 98.1L190.5 100.8L191.2 100.2L190.8 98.5L191.9 96.3L193.0 95.6L193.6 94.0L196.3 95.3L198.8 94.5L199.8 95.2L199.6 99.0L200.8 99.5L201.6 103.3L200.3 105.3L200.3 107.6L206.0 105.8L206.6 107.6L206.4 108.9L205.1 109.1L203.3 112.6L205.0 113.4L203.8 115.7L201.6 117.1L200.1 117.4L197.5 120.3L196.5 120.3L195.2 119.1L195.3 117.6L193.3 117.7L192.7 116.6L189.5 119.1L187.7 119.6L186.6 118.4L184.8 119.8L182.1 114.0L179.9 115.8L178.5 115.8L177.9 114.1L179.0 110.9L178.5 109.5L174.5 108.7L174.3 108.2Z', label: [191.8, 89.4] },
    { key: '경기', d: 'M161.8 131.9L159.9 133.2L158.9 134.7L160.9 136.3L161.9 136.3L162.9 138.8L165.1 139.9L164.8 141.3L162.1 140.5L161.4 141.6L160.0 140.4L158.7 142.0L156.8 141.8L156.6 139.9L158.1 138.3L158.3 136.9L157.2 134.7L158.7 134.5L159.5 133.1L161.8 131.9Z M250.8 140.8L249.9 141.4L249.1 144.0L248.4 143.9L246.0 148.6L242.2 148.1L241.7 152.4L239.3 153.4L236.6 155.6L236.6 157.1L235.5 157.4L232.7 156.1L231.4 157.1L230.4 156.4L228.1 157.5L228.1 159.7L225.9 161.5L223.2 161.9L222.4 163.2L223.8 164.8L221.9 166.3L219.7 166.2L219.2 167.0L216.5 168.5L215.0 171.9L213.5 170.0L211.4 169.6L209.6 168.4L208.2 166.3L207.2 166.2L203.7 164.4L202.6 165.0L201.3 164.3L198.2 167.6L197.1 167.5L194.9 168.6L192.0 167.9L185.3 170.8L184.9 168.8L183.6 167.8L181.8 168.2L181.7 166.6L180.4 165.6L178.8 162.9L178.7 162.0L176.6 160.9L175.9 158.8L173.0 158.8L172.8 156.9L173.8 155.1L174.5 151.7L173.6 151.0L174.4 149.3L176.4 149.2L177.1 147.0L176.0 144.7L175.1 145.8L172.6 145.7L171.2 148.3L168.1 150.5L166.9 148.4L167.6 147.3L165.9 146.0L166.4 141.5L167.2 140.1L166.2 138.8L168.0 136.3L171.6 137.5L173.4 137.1L176.0 138.1L176.0 135.9L178.8 133.8L177.1 133.1L174.7 133.7L171.0 132.5L170.8 131.4L168.4 129.5L168.1 128.0L169.1 127.4L171.8 123.5L173.1 120.9L174.4 120.4L175.1 118.2L174.3 116.2L172.3 114.7L172.5 112.1L173.7 111.8L174.3 108.2L174.5 108.7L178.5 109.5L179.0 110.9L177.9 114.1L178.5 115.8L179.9 115.8L182.1 114.0L184.8 119.8L186.6 118.4L187.7 119.6L189.5 119.1L192.7 116.6L193.3 117.7L195.3 117.6L195.2 119.1L196.5 120.3L197.5 120.3L200.1 117.4L201.6 117.1L203.8 115.7L205.0 113.4L203.3 112.6L205.1 109.1L206.4 108.9L206.6 107.6L206.0 105.8L200.3 107.6L200.3 105.3L201.6 103.3L200.8 99.5L199.6 99.0L199.8 95.2L198.8 94.5L196.3 95.3L193.6 94.0L193.0 95.6L191.9 96.3L190.8 98.5L191.2 100.2L190.5 100.8L188.3 98.1L185.6 99.5L184.7 102.6L184.7 104.3L182.7 105.8L180.8 106.1L178.4 104.7L177.2 103.4L176.3 105.6L172.4 104.4L171.0 104.5L168.9 102.1L165.6 100.1L164.0 101.1L163.4 103.1L161.9 103.4L159.0 105.0L157.6 102.9L157.2 101.2L155.6 98.7L156.1 97.4L155.2 96.4L155.5 93.8L154.8 92.9L155.4 90.5L155.6 89.5L154.5 87.7L156.2 87.2L157.7 87.5L158.6 88.7L161.9 89.0L164.2 86.6L166.0 85.4L167.0 81.5L165.9 80.7L168.3 78.0L166.8 76.1L167.2 75.1L166.3 72.8L166.9 69.5L168.2 70.6L170.1 71.0L172.5 69.8L172.1 67.8L173.9 66.6L175.3 66.9L176.5 65.8L179.1 65.9L178.6 64.1L179.3 61.9L181.0 62.2L182.5 63.4L183.1 61.4L184.0 60.2L184.1 58.0L182.0 57.4L180.7 56.0L178.9 57.6L178.5 56.7L176.5 57.3L175.6 55.6L172.7 52.9L174.4 50.3L178.8 46.1L182.5 43.7L184.2 45.5L186.6 45.6L188.7 44.9L189.7 46.1L191.1 44.7L190.5 42.6L191.7 42.4L194.4 40.4L197.9 39.1L200.9 37.0L201.3 39.6L201.0 41.8L202.6 42.8L204.0 41.8L205.1 42.8L205.6 44.6L205.4 46.0L206.4 47.4L207.2 49.7L209.8 51.0L212.4 49.5L213.6 47.7L215.0 48.1L214.8 50.5L213.9 52.0L214.5 54.0L216.7 54.0L217.5 56.0L222.3 54.2L223.9 54.3L224.6 55.4L226.0 54.1L226.8 54.8L227.3 58.3L227.0 59.5L228.1 63.6L229.2 64.6L231.5 65.2L234.5 65.1L235.1 67.3L234.9 68.3L239.5 69.5L240.3 71.0L240.6 74.2L239.3 77.3L238.0 77.2L236.3 79.1L234.0 80.5L233.4 82.2L234.2 83.6L233.1 85.3L234.9 88.3L232.0 91.2L234.6 92.3L236.3 92.1L235.3 95.5L235.5 97.8L234.3 99.6L236.0 101.0L237.6 100.6L239.4 98.8L241.4 99.7L243.4 101.6L246.8 103.7L247.7 105.1L251.2 104.5L252.2 105.4L254.3 105.2L255.8 107.2L258.7 108.3L258.1 109.7L255.3 110.1L252.8 112.8L252.8 114.2L254.5 117.0L255.1 120.3L254.4 120.7L253.1 124.1L253.1 125.8L251.7 126.3L251.7 129.8L252.4 132.0L251.3 132.9L251.6 136.8L250.8 137.8L250.8 140.8Z', label: [206.4, 108.8] },
    { key: '인천', d: 'M122.8 135.3L123.6 136.8L125.7 138.6L126.9 139.0L125.5 141.0L123.5 141.5L123.2 140.2L121.5 139.5L121.3 137.8L122.8 135.3Z M151.1 133.9L152.5 134.3L153.5 136.7L152.0 137.5L150.1 139.9L148.0 139.0L148.5 135.3L151.1 133.9Z M146.5 122.0L148.8 124.5L148.3 125.9L146.6 126.3L145.5 123.0L146.5 122.0Z M159.5 113.3L160.0 114.4L158.6 115.3L156.7 115.6L154.0 116.7L153.1 118.4L148.8 121.1L147.1 121.0L146.8 119.9L145.2 118.6L143.4 118.5L142.1 116.6L143.5 116.1L148.1 113.1L150.6 113.5L152.1 113.0L153.3 110.4L155.4 110.8L158.5 112.0L159.5 113.3Z M176.3 105.6L174.3 108.2L173.7 111.8L172.5 112.1L172.3 114.7L174.3 116.2L175.1 118.2L174.4 120.4L173.1 120.9L171.8 123.5L171.3 124.3L166.0 128.5L162.5 128.6L162.1 125.6L161.0 124.5L161.0 120.3L160.7 116.9L161.5 113.7L161.4 110.7L161.7 108.2L160.7 107.7L159.0 105.0L161.9 103.4L163.4 103.1L164.0 101.1L165.6 100.1L168.9 102.1L171.0 104.5L172.4 104.4L176.3 105.6Z M140.0 89.3L139.4 92.6L141.4 94.2L143.4 94.6L143.8 97.2L141.1 99.6L139.7 99.8L139.9 97.8L139.1 95.9L136.6 94.5L135.4 93.3L136.6 92.4L136.9 89.9L140.0 89.3Z M135.1 83.0L137.2 84.1L139.9 84.0L140.5 84.6L139.1 87.0L137.2 87.9L135.6 87.4L133.7 87.8L132.1 89.0L130.5 87.5L131.7 85.4L131.8 84.0L132.9 82.9L135.1 83.0Z M155.4 90.5L154.8 92.9L155.5 93.8L155.2 96.4L156.1 97.4L155.6 98.7L155.8 100.1L157.1 103.3L155.3 104.1L154.7 105.8L153.4 104.7L151.8 105.4L151.3 104.0L148.4 104.5L145.9 104.4L143.8 102.9L143.4 100.6L146.0 98.9L144.5 95.1L141.9 93.6L141.1 92.1L141.0 89.5L142.0 88.5L141.6 85.3L143.4 84.0L145.1 82.0L148.4 81.5L150.6 84.0L154.0 86.1L154.3 88.0L155.4 90.5Z M13.4 80.0L14.6 80.0L14.5 82.9L13.8 83.8L11.6 84.0L11.3 82.4L13.4 80.0Z M11.8 67.0L13.4 66.7L15.2 67.3L15.3 69.7L13.5 70.6L12.6 73.3L8.0 72.6L6.0 69.0L6.3 67.4L8.1 68.2L11.8 67.0Z', label: [127.1, 114.3] },
    { key: '강원', d: 'M376.9 147.5L375.0 147.6L372.2 149.3L371.5 150.6L369.7 150.4L369.2 151.8L368.0 152.4L366.1 154.6L366.6 157.4L363.7 157.7L359.5 153.8L356.0 152.0L354.4 152.7L353.5 155.1L347.2 153.5L345.4 154.2L344.2 152.5L342.4 152.8L340.4 157.3L338.8 157.3L336.5 156.6L335.0 154.1L333.5 154.2L331.7 153.2L330.1 155.5L329.1 156.1L329.9 158.3L329.1 158.9L327.8 157.8L325.1 157.7L324.2 156.5L321.3 155.3L319.5 154.4L316.6 154.1L314.3 152.9L312.4 153.0L310.6 151.7L310.4 150.7L308.4 150.1L307.2 151.1L303.5 150.8L301.4 149.3L301.7 147.5L296.7 146.4L296.2 147.2L293.3 148.3L291.8 147.5L291.1 146.2L292.0 145.1L295.9 142.7L296.5 140.9L295.1 140.1L291.4 141.6L290.2 139.7L288.3 139.7L287.7 138.5L286.1 137.7L284.0 139.2L283.9 140.6L282.5 140.9L280.2 140.3L279.1 141.6L276.6 142.9L273.5 143.4L272.8 142.2L273.5 140.9L272.0 139.1L271.9 138.1L269.3 136.8L266.4 137.9L264.3 139.9L265.5 143.5L264.3 145.7L262.8 147.0L260.5 145.8L259.7 146.6L256.0 147.5L254.0 147.7L252.3 146.5L251.2 144.7L250.5 141.4L250.8 140.8L250.8 137.8L251.6 136.8L251.3 132.9L252.4 132.0L251.7 129.8L251.7 126.3L253.1 125.8L253.1 124.1L254.4 120.7L255.1 120.3L254.5 117.0L252.8 114.2L252.8 112.8L255.3 110.1L258.1 109.7L258.7 108.3L255.8 107.2L254.3 105.2L252.2 105.4L251.2 104.5L247.7 105.1L246.8 103.7L243.4 101.6L241.4 99.7L239.4 98.8L237.6 100.6L236.0 101.0L234.3 99.6L235.5 97.8L235.3 95.5L236.3 92.1L234.6 92.3L232.0 91.2L234.9 88.3L233.1 85.3L234.2 83.6L233.4 82.2L234.0 80.5L236.3 79.1L238.0 77.2L239.3 77.3L240.6 74.2L240.3 71.0L239.5 69.5L234.9 68.3L235.1 67.3L234.5 65.1L231.5 65.2L229.2 64.6L228.1 63.6L227.0 59.5L227.3 58.3L226.8 54.8L226.0 54.1L224.6 55.4L223.9 54.3L222.3 54.2L217.5 56.0L216.7 54.0L214.5 54.0L213.9 52.0L214.8 50.5L215.0 48.1L213.6 47.7L212.4 49.5L209.8 51.0L207.2 49.7L206.4 47.4L205.4 46.0L205.6 44.6L205.1 42.8L204.0 41.8L202.6 42.8L201.0 41.8L201.3 39.6L200.9 37.0L203.1 35.3L203.6 33.4L204.8 32.9L206.6 34.6L207.8 34.4L211.4 32.5L212.6 33.2L215.3 33.6L216.6 34.6L218.8 33.2L219.6 33.5L222.7 32.4L225.5 32.9L227.4 34.6L229.5 34.5L230.4 35.9L232.1 35.9L234.7 33.8L238.3 32.4L239.8 32.3L242.2 33.4L246.3 33.1L247.0 32.1L249.4 32.6L250.7 31.6L253.1 31.1L255.0 33.8L258.2 33.4L261.4 32.1L264.6 32.7L268.7 34.3L275.4 35.0L282.2 31.3L287.3 28.3L289.4 26.4L289.9 25.4L292.5 23.2L294.0 19.7L295.0 10.7L294.7 8.1L295.5 6.4L297.8 6.0L301.4 10.5L302.1 13.0L303.5 14.8L303.5 16.4L304.8 19.1L307.0 21.7L306.0 22.1L306.2 23.7L307.3 25.6L310.7 29.3L311.5 32.6L313.4 34.9L314.8 39.3L316.5 41.8L316.2 43.0L317.0 46.1L318.0 47.5L318.0 50.6L320.1 54.0L322.5 56.3L323.3 58.9L325.3 61.2L327.1 62.9L327.9 64.7L330.8 69.5L332.1 70.5L332.1 71.5L335.6 75.0L335.2 76.3L338.9 80.7L339.1 81.6L347.5 90.3L349.6 93.3L352.9 96.5L352.9 97.9L351.9 99.6L352.7 101.7L357.6 106.1L358.0 107.9L357.3 109.6L358.0 111.4L361.0 115.7L363.1 117.7L363.9 121.5L365.7 123.4L368.0 124.9L368.1 126.6L369.3 128.5L369.5 130.5L372.1 132.3L372.0 133.4L374.2 134.6L374.0 136.0L376.3 138.9L375.1 139.9L375.6 141.2L375.0 142.9L375.1 144.5L376.9 147.5Z', label: [293.5, 91.2] },
    { key: '충청권', d: 'M321.3 155.3L319.6 157.9L316.0 157.4L314.5 158.6L315.0 160.1L312.9 162.4L310.6 162.9L310.5 163.9L306.6 166.7L306.3 168.0L304.9 168.6L304.8 171.1L303.6 173.6L305.4 174.7L305.5 176.2L303.3 179.9L300.2 179.6L299.1 180.9L296.5 179.3L295.5 179.5L293.6 177.6L292.5 175.5L289.3 173.9L288.7 176.4L287.1 176.3L287.5 179.5L283.3 179.0L281.3 177.7L279.2 179.1L278.8 180.4L277.0 180.6L275.0 179.4L274.7 181.6L273.0 186.0L275.8 188.5L276.0 189.9L274.2 189.8L272.2 188.1L270.6 189.0L269.4 188.9L267.4 187.0L266.4 188.8L265.1 190.0L265.1 191.2L261.6 191.4L265.2 194.0L265.6 195.3L265.1 198.5L261.8 197.4L260.6 194.9L259.7 196.9L258.6 197.0L258.7 199.0L256.7 199.0L254.6 201.1L256.7 203.0L259.6 203.3L260.6 204.6L260.6 206.2L262.7 207.5L263.2 209.1L261.1 211.8L261.3 213.7L260.5 215.9L261.3 217.4L260.5 219.0L261.9 223.6L261.2 224.9L258.9 226.3L258.0 228.3L258.8 231.5L261.1 231.6L262.0 229.9L265.0 231.3L266.5 233.4L267.9 233.9L269.0 232.6L271.2 231.9L274.1 233.4L272.8 234.9L274.4 237.4L274.5 238.7L273.4 239.4L271.5 238.0L269.3 238.8L268.5 240.0L270.1 243.4L269.4 245.7L267.9 246.7L267.1 249.0L267.4 251.5L265.4 253.2L263.9 252.9L262.9 254.4L260.8 256.0L259.0 254.4L254.9 255.6L253.9 256.7L249.5 255.0L247.5 254.9L246.8 252.7L245.8 252.2L243.9 254.3L243.5 252.7L242.2 251.5L240.6 249.1L240.6 248.0L238.5 245.2L239.4 242.5L238.7 239.3L239.1 237.2L237.6 235.6L235.3 235.0L233.8 234.1L232.8 234.9L230.9 235.2L230.3 233.1L231.2 230.5L231.5 226.0L233.5 222.5L233.3 220.8L235.7 219.6L234.7 217.5L232.6 217.4L231.6 218.7L230.6 216.4L231.6 214.8L229.8 214.0L227.8 214.7L226.4 214.1L223.8 214.2L223.9 211.5L223.3 210.7L224.2 210.4L224.3 207.6L223.8 205.9L222.3 205.8L221.5 204.1L218.7 203.8L217.7 202.1L216.4 201.8L215.9 198.7L214.2 196.9L214.8 195.0L215.8 194.6L216.4 192.4L214.7 191.5L216.4 190.1L216.5 188.6L217.8 187.5L219.0 187.5L218.7 185.5L222.6 184.9L223.4 186.1L224.5 185.1L224.5 183.6L223.2 182.5L223.7 181.4L222.2 179.6L220.2 178.2L218.4 178.0L218.6 175.7L216.3 174.9L216.4 172.7L215.0 171.9L216.5 168.5L219.2 167.0L219.7 166.2L221.9 166.3L223.8 164.8L222.4 163.2L223.2 161.9L225.9 161.5L228.1 159.7L228.1 157.5L230.4 156.4L231.4 157.1L232.7 156.1L235.5 157.4L236.6 157.1L236.6 155.6L239.3 153.4L241.7 152.4L242.2 148.1L246.0 148.6L248.4 143.9L249.1 144.0L249.9 141.4L250.8 140.8L250.5 141.4L251.2 144.7L252.3 146.5L254.0 147.7L256.0 147.5L259.7 146.6L260.5 145.8L262.8 147.0L264.3 145.7L265.5 143.5L264.3 139.9L266.4 137.9L269.3 136.8L271.9 138.1L272.0 139.1L273.5 140.9L272.8 142.2L273.5 143.4L276.6 142.9L279.1 141.6L280.2 140.3L282.5 140.9L283.9 140.6L284.0 139.2L286.1 137.7L287.7 138.5L288.3 139.7L290.2 139.7L291.4 141.6L295.1 140.1L296.5 140.9L295.9 142.7L292.0 145.1L291.1 146.2L291.8 147.5L293.3 148.3L296.2 147.2L296.7 146.4L301.7 147.5L301.4 149.3L303.5 150.8L307.2 151.1L308.4 150.1L310.4 150.7L310.6 151.7L312.4 153.0L314.3 152.9L316.6 154.1L319.5 154.4L321.3 155.3Z M142.5 199.0L144.4 199.6L145.5 201.9L144.8 205.0L145.3 208.0L147.7 213.5L148.3 217.8L147.0 219.1L146.1 218.2L144.1 217.8L143.3 218.6L140.7 215.8L139.8 213.0L140.4 210.7L139.4 204.3L138.6 203.3L138.6 201.7L140.9 199.4L142.5 199.0Z M185.3 170.8L192.0 167.9L194.9 168.6L197.1 167.5L198.2 167.6L201.3 164.3L202.6 165.0L203.7 164.4L207.2 166.2L208.2 166.3L209.6 168.4L211.4 169.6L213.5 170.0L215.0 171.9L216.4 172.7L216.3 174.9L218.6 175.7L218.4 178.0L220.2 178.2L222.2 179.6L223.7 181.4L223.2 182.5L224.5 183.6L224.5 185.1L223.4 186.1L222.6 184.9L218.7 185.5L219.0 187.5L217.8 187.5L216.5 188.6L216.4 190.1L214.7 191.5L211.8 191.1L208.3 188.2L205.1 187.4L202.9 190.0L203.6 191.4L205.0 191.4L205.2 192.7L204.5 194.0L204.7 196.8L204.5 199.7L206.6 200.7L207.5 202.1L207.5 203.6L205.9 206.4L206.6 207.7L205.7 208.7L208.4 213.8L208.1 215.5L210.0 217.4L212.5 218.7L214.4 218.1L214.3 222.0L213.5 223.3L214.1 224.5L212.7 226.6L212.6 229.5L211.9 230.8L214.3 232.5L214.5 235.4L217.0 236.8L217.7 238.5L219.0 239.9L219.9 237.7L220.9 236.9L220.5 232.7L221.5 231.9L222.8 232.6L222.6 233.9L223.7 235.6L224.3 237.6L227.0 239.4L229.0 237.4L228.9 236.6L230.9 235.2L232.8 234.9L233.8 234.1L235.3 235.0L237.6 235.6L239.1 237.2L238.7 239.3L239.4 242.5L238.5 245.2L240.6 248.0L240.6 249.1L242.2 251.5L241.1 251.7L240.7 254.1L241.6 254.2L240.6 257.4L239.3 256.9L238.6 255.7L234.4 254.9L234.6 257.0L234.0 258.9L231.9 260.0L230.5 260.2L228.9 259.3L228.0 259.7L227.1 257.5L225.7 255.6L223.7 257.4L221.6 254.8L220.6 253.0L220.5 249.5L220.1 247.7L218.8 245.5L216.3 246.0L215.4 247.2L213.7 247.7L212.0 247.2L211.6 249.0L208.4 248.4L208.0 249.8L206.4 249.0L205.6 250.0L203.1 249.7L202.8 251.4L198.8 250.6L197.2 249.1L196.3 244.4L194.2 245.0L192.7 243.7L191.6 244.1L189.0 243.0L186.4 244.7L184.0 244.5L182.5 247.2L182.6 249.3L181.8 252.3L179.1 253.6L177.6 254.8L174.9 255.1L172.8 255.9L171.7 258.0L165.9 257.1L166.4 255.1L164.6 252.8L163.7 252.7L163.8 249.2L161.7 247.6L159.4 244.8L158.0 245.6L156.3 243.8L154.3 243.5L155.3 240.2L156.7 239.1L155.7 236.8L155.7 235.0L157.0 232.7L155.5 229.5L154.7 229.1L153.6 226.8L157.4 224.6L154.1 221.4L151.8 221.2L152.4 218.3L153.1 216.9L152.0 214.5L151.3 209.6L152.2 208.4L150.4 206.2L149.2 201.6L149.6 200.6L151.5 199.7L151.3 198.6L150.0 197.7L150.9 195.0L150.4 194.0L148.8 193.8L149.0 196.0L147.4 200.2L146.4 200.0L145.2 198.5L142.8 197.7L142.5 193.6L140.9 193.7L141.5 196.5L142.1 197.7L139.4 200.6L137.2 201.8L136.4 200.6L136.6 198.5L137.5 197.4L136.6 194.1L134.9 193.1L134.8 190.9L135.6 190.1L135.5 188.1L134.1 188.9L132.2 191.3L130.9 191.3L129.8 193.1L127.9 192.7L124.5 193.7L124.5 191.8L125.8 191.9L125.8 190.2L127.7 188.8L130.6 190.0L131.6 188.5L130.2 188.1L128.8 185.5L127.2 185.1L125.9 185.7L126.2 187.7L125.0 188.8L123.9 188.0L124.8 186.7L122.3 183.5L124.4 183.4L125.5 182.0L126.7 178.4L125.7 177.2L127.1 176.4L128.0 177.5L129.5 176.2L129.1 174.4L130.6 171.3L133.8 170.2L133.2 172.4L131.6 173.2L133.3 174.8L134.1 173.3L135.4 172.9L136.5 171.0L137.2 168.4L136.5 165.1L138.4 164.2L138.8 166.0L138.0 167.0L137.9 169.2L139.3 170.8L139.4 172.1L137.3 176.8L139.1 177.2L136.3 179.2L137.5 180.1L140.7 179.2L139.4 177.3L139.7 175.5L141.0 176.3L142.7 176.1L143.3 174.7L142.7 173.5L145.2 172.0L146.3 170.6L144.1 167.1L140.4 165.5L140.8 164.1L139.8 162.3L143.7 160.5L147.6 160.2L149.5 161.1L151.7 164.7L152.3 163.3L149.8 159.2L153.2 155.4L154.9 155.9L155.6 157.4L161.0 160.0L164.3 161.8L169.3 161.7L170.4 162.3L175.3 163.9L175.3 164.8L177.0 168.9L177.8 168.9L178.1 171.6L178.9 172.6L179.3 175.0L180.5 173.5L183.1 172.5L185.5 172.2L185.3 170.8Z M230.9 235.2L228.9 236.6L229.0 237.4L227.0 239.4L224.3 237.6L223.7 235.6L222.6 233.9L222.8 232.6L221.5 231.9L220.5 232.7L220.9 236.9L219.9 237.7L219.0 239.9L217.7 238.5L217.0 236.8L214.5 235.4L214.3 232.5L211.9 230.8L212.6 229.5L212.7 226.6L214.1 224.5L213.5 223.3L214.3 222.0L214.4 218.1L215.4 217.4L217.9 217.4L220.0 214.9L220.6 212.7L220.4 211.3L222.1 209.9L223.3 210.7L223.9 211.5L223.8 214.2L226.4 214.1L227.8 214.7L229.8 214.0L231.6 214.8L230.6 216.4L231.6 218.7L232.6 217.4L234.7 217.5L235.7 219.6L233.3 220.8L233.5 222.5L231.5 226.0L231.2 230.5L230.3 233.1L230.9 235.2Z M214.7 191.5L216.4 192.4L215.8 194.6L214.8 195.0L214.2 196.9L215.9 198.7L216.4 201.8L217.7 202.1L218.7 203.8L221.5 204.1L222.3 205.8L223.8 205.9L224.3 207.6L224.2 210.4L223.3 210.7L222.1 209.9L220.4 211.3L220.6 212.7L220.0 214.9L217.9 217.4L215.4 217.4L214.4 218.1L212.5 218.7L210.0 217.4L208.1 215.5L208.4 213.8L205.7 208.7L206.6 207.7L205.9 206.4L207.5 203.6L207.5 202.1L206.6 200.7L204.5 199.7L204.7 196.8L204.5 194.0L205.2 192.7L205.0 191.4L203.6 191.4L202.9 190.0L205.1 187.4L208.3 188.2L211.8 191.1L214.7 191.5Z', label: [181.1, 206.9] },
    { key: '전라권', d: 'M138.1 294.6L138.8 295.3L138.1 297.0L136.9 297.5L134.9 299.5L133.8 298.0L135.4 297.7L135.9 296.3L137.1 296.2L138.1 294.6Z M242.2 251.5L243.5 252.7L243.9 254.3L245.8 252.2L246.8 252.7L247.5 254.9L249.5 255.0L253.9 256.7L254.9 255.6L259.0 254.4L260.8 256.0L260.7 258.4L262.2 259.6L263.3 263.8L261.2 265.1L261.7 266.4L258.8 268.8L258.0 271.0L257.2 270.7L255.5 272.2L253.9 272.4L252.7 273.7L250.6 273.2L248.6 277.7L247.1 278.5L244.0 281.4L244.0 286.1L242.7 287.2L242.3 290.0L241.4 290.7L240.8 292.6L241.4 295.0L240.2 296.0L240.0 298.2L238.2 300.1L238.5 301.1L241.1 303.1L241.3 304.0L243.3 307.7L242.1 308.4L242.0 310.0L242.7 311.2L244.5 311.4L244.1 314.4L242.4 315.5L240.0 319.3L241.0 321.4L240.8 322.5L238.6 324.5L237.5 324.8L233.8 322.1L231.5 320.0L229.2 319.2L226.1 319.9L222.4 325.3L220.2 323.6L216.2 325.3L214.9 324.3L212.8 324.5L209.8 322.1L209.2 324.1L208.1 324.1L205.5 322.5L203.8 324.2L201.4 325.7L197.2 324.0L196.0 323.9L196.5 321.8L197.5 322.1L197.9 319.3L196.8 317.5L196.0 318.2L194.8 317.0L195.7 316.1L196.2 313.0L195.3 312.5L195.1 309.7L193.4 310.4L190.1 313.4L190.6 315.7L189.5 316.5L187.2 316.5L186.9 315.4L185.3 314.4L184.4 312.8L184.9 312.0L182.1 310.1L180.7 309.6L178.8 307.7L177.8 309.4L174.0 309.6L172.7 311.1L173.0 313.8L171.3 316.5L171.4 318.3L170.5 319.4L169.3 319.4L168.9 320.9L166.4 320.7L164.7 323.7L163.1 323.6L161.5 322.2L159.7 323.3L160.5 325.1L157.4 324.3L155.8 324.9L154.8 323.1L155.0 320.8L151.9 317.4L152.5 314.9L151.7 313.7L149.3 313.1L147.8 312.3L148.9 310.8L152.1 304.5L154.9 303.1L156.6 303.7L158.2 302.4L161.4 302.2L162.5 300.9L162.5 299.6L164.9 299.6L166.2 301.1L166.8 298.6L164.0 297.3L162.5 298.2L159.3 297.7L156.6 297.9L155.6 298.7L152.7 298.1L150.8 296.3L150.7 293.4L152.2 291.3L153.4 291.2L155.9 288.3L158.1 287.2L158.9 287.5L161.3 285.1L163.3 282.4L163.0 278.5L164.5 277.6L168.9 277.5L171.2 278.0L174.4 279.6L175.0 277.3L171.6 275.6L168.9 273.6L168.4 272.4L171.4 271.0L175.9 271.2L176.7 270.3L176.9 268.4L175.6 267.5L174.4 268.8L171.8 268.6L170.9 269.1L168.9 268.4L167.1 268.3L166.5 269.4L162.4 269.1L162.0 266.2L162.4 263.7L160.8 263.2L155.6 263.9L155.0 260.9L158.7 260.4L164.5 260.2L166.4 259.7L167.4 258.2L171.0 258.6L171.7 258.0L172.8 255.9L174.9 255.1L177.6 254.8L179.1 253.6L181.8 252.3L182.6 249.3L182.5 247.2L184.0 244.5L186.4 244.7L189.0 243.0L191.6 244.1L192.7 243.7L194.2 245.0L196.3 244.4L197.2 249.1L198.8 250.6L202.8 251.4L203.1 249.7L205.6 250.0L206.4 249.0L208.0 249.8L208.4 248.4L211.6 249.0L212.0 247.2L213.7 247.7L215.4 247.2L216.3 246.0L218.8 245.5L220.1 247.7L220.5 249.5L220.6 253.0L221.6 254.8L223.7 257.4L225.7 255.6L227.1 257.5L228.0 259.7L228.9 259.3L230.5 260.2L231.9 260.0L234.0 258.9L234.6 257.0L234.4 254.9L238.6 255.7L239.3 256.9L240.6 257.4L241.6 254.2L240.7 254.1L241.1 251.7L242.2 251.5Z M43.7 441.6L45.0 441.9L45.8 443.6L47.7 446.0L46.8 446.6L45.3 446.1L45.1 445.0L43.7 444.4L43.7 441.6Z M157.2 433.7L158.3 434.6L160.0 434.6L159.4 437.1L157.1 438.8L155.3 439.4L153.7 437.8L154.6 434.7L156.5 433.4L157.2 433.7Z M166.0 432.2L167.6 433.2L166.5 435.3L167.5 437.6L166.1 440.3L163.9 438.6L163.3 437.0L164.9 434.8L163.8 433.7L165.1 431.7L166.0 432.2Z M184.0 430.2L186.6 434.2L185.8 436.2L183.3 436.5L180.5 434.2L182.4 430.8L184.0 430.2Z M158.7 428.4L160.9 429.1L162.4 430.2L163.1 431.5L162.0 432.1L162.5 433.6L160.2 434.4L158.1 433.8L157.1 432.8L158.5 429.9L158.7 428.4Z M212.4 426.8L212.9 429.1L212.4 430.7L210.1 430.1L210.6 428.2L212.4 426.8Z M117.5 420.3L118.7 421.7L120.6 421.3L121.7 424.3L120.1 423.9L118.6 424.6L118.1 423.7L116.5 423.7L116.0 421.8L117.5 420.3Z M191.3 418.2L193.6 419.0L192.6 420.8L190.2 422.0L189.0 420.9L189.1 419.3L191.3 418.2Z M179.9 417.0L180.5 417.7L182.2 417.2L183.0 418.5L184.4 419.0L183.3 421.1L182.0 420.6L180.3 422.3L179.3 419.8L177.5 419.6L176.7 420.3L175.2 419.5L175.8 417.5L177.0 418.9L178.2 417.4L179.9 417.0Z M195.1 414.8L196.6 416.2L199.5 416.5L200.0 418.7L198.8 418.6L196.3 419.3L192.9 416.5L193.2 414.7L195.1 414.8Z M167.8 412.2L169.1 412.6L171.5 414.8L171.3 416.1L172.8 420.0L174.5 420.9L173.7 422.8L171.5 423.4L170.4 422.4L168.5 422.8L167.2 420.7L165.0 418.9L164.2 414.2L164.9 413.2L167.8 412.2Z M188.1 411.3L188.5 412.3L187.2 415.3L186.0 416.7L181.8 415.1L182.4 413.0L183.4 412.1L184.9 412.2L187.0 413.4L188.1 411.3Z M211.6 411.1L212.8 412.2L213.6 414.3L211.9 413.8L212.2 412.1L211.6 411.1Z M179.5 408.4L180.4 409.7L182.0 413.4L179.6 414.1L176.1 414.4L174.7 416.9L174.1 416.3L174.8 414.2L173.3 413.8L174.0 411.9L175.9 409.3L176.9 409.4L179.5 408.4Z M196.1 407.0L197.5 407.5L198.3 409.6L197.6 412.1L195.2 410.2L194.9 407.7L196.1 407.0Z M255.3 406.6L255.7 408.0L255.4 410.9L253.7 410.7L254.6 407.4L255.3 406.6Z M228.6 405.5L231.6 406.5L231.9 405.8L234.3 407.8L234.2 409.6L230.8 411.3L230.7 409.3L228.7 408.6L227.9 407.1L228.6 405.5Z M209.8 403.5L210.7 405.2L209.0 409.3L207.1 409.5L205.5 409.1L203.7 409.6L202.1 409.4L200.1 406.1L202.1 403.8L203.1 405.4L204.6 404.9L207.1 403.3L208.0 404.0L209.8 403.5Z M228.2 398.4L229.8 399.3L228.4 401.8L230.7 402.0L231.6 403.3L230.0 404.4L227.7 404.9L227.1 403.1L228.2 402.6L227.3 401.2L226.3 401.0L228.2 398.4Z M250.2 397.7L251.4 397.8L251.9 399.4L253.3 401.0L254.6 403.5L252.6 404.0L252.3 403.2L249.0 401.3L248.1 399.1L250.2 397.7Z M133.9 394.2L138.1 396.0L138.3 397.8L140.7 398.4L144.2 402.4L143.4 406.1L142.3 407.0L142.9 408.3L140.7 410.9L138.9 412.0L137.2 411.6L136.6 413.0L135.1 412.7L134.9 414.5L133.4 414.5L130.1 416.5L127.9 417.0L124.9 416.3L124.8 414.9L123.3 414.3L122.9 412.9L121.3 410.7L122.3 408.5L125.7 405.2L127.8 404.3L128.3 402.6L129.8 402.1L132.0 399.4L134.3 399.3L134.7 398.2L133.2 396.2L133.9 394.2Z M103.1 390.3L103.5 392.8L102.0 393.5L100.8 393.1L100.4 391.8L103.1 390.3Z M119.7 389.8L120.9 391.8L122.4 392.6L123.0 394.2L121.9 395.7L122.4 397.5L121.0 397.6L120.6 398.8L118.1 400.0L118.0 396.5L119.4 396.9L120.6 395.3L119.3 392.3L118.1 392.4L118.2 390.4L119.7 389.8Z M118.2 387.4L118.4 389.2L117.3 391.7L118.8 392.9L119.4 394.7L118.6 396.3L115.8 396.7L115.2 392.7L115.1 390.1L116.6 389.7L116.6 388.6L118.2 387.4Z M125.9 386.0L128.8 387.2L129.2 390.1L127.0 391.6L124.4 391.2L122.8 388.7L123.5 387.0L125.9 386.0Z M120.9 385.0L121.1 386.5L120.5 389.0L119.3 387.9L119.4 385.0L120.9 385.0Z M129.6 383.0L129.7 385.1L128.5 386.2L126.9 385.4L126.8 384.2L129.6 383.0Z M70.8 383.5L72.6 384.2L71.3 385.4L71.0 387.1L69.7 387.5L69.9 389.0L68.7 389.5L68.6 391.0L67.0 390.4L66.3 389.0L67.4 385.7L68.5 383.7L70.8 383.5Z M52.8 382.4L53.0 384.0L52.2 385.4L50.1 386.2L52.0 383.0L52.8 382.4Z M250.8 380.3L253.7 381.9L254.1 383.3L253.0 385.3L254.4 387.3L254.9 390.3L254.2 392.1L255.3 394.1L253.7 394.6L250.9 393.9L247.8 391.0L248.9 389.6L248.9 387.8L250.8 386.4L251.6 384.5L251.5 382.3L250.8 380.3Z M111.9 380.6L112.5 381.5L115.5 382.5L115.0 385.0L113.4 385.6L112.9 387.0L111.7 387.7L107.8 385.7L107.7 382.5L109.8 382.2L111.3 379.9L111.9 380.6Z M120.7 375.9L121.9 376.6L124.0 376.2L125.2 377.9L127.1 377.9L129.5 380.5L129.7 381.6L127.9 383.5L125.7 384.8L123.7 385.2L122.9 383.9L120.1 382.7L119.6 381.9L120.0 379.0L120.6 378.4L119.7 376.6L120.7 375.9Z M114.1 373.4L114.3 377.7L112.6 378.5L109.8 378.4L110.5 380.2L109.9 381.5L108.0 382.1L106.1 381.0L105.7 377.2L107.2 376.1L109.4 376.2L111.8 374.7L112.3 373.6L114.1 373.4Z M127.6 373.6L128.0 377.5L125.0 377.5L124.0 375.9L122.1 376.0L122.2 374.6L124.7 373.9L126.6 371.6L127.6 373.6Z M123.3 365.9L125.1 366.6L126.1 369.5L123.3 371.4L123.8 373.6L122.2 374.2L121.6 372.8L118.9 369.1L120.8 368.1L122.4 369.0L123.3 365.9Z M248.4 364.3L250.6 365.1L250.6 366.9L248.4 367.4L246.4 365.7L248.4 364.3Z M137.5 362.1L138.7 363.3L140.6 363.3L141.1 364.8L139.8 365.2L139.7 368.0L142.2 367.7L143.4 369.3L142.3 372.5L140.2 372.1L140.8 370.2L140.4 369.2L135.9 368.5L134.3 370.0L132.1 369.1L133.3 368.2L135.0 368.2L136.3 367.4L137.9 364.9L136.3 363.2L137.5 362.1Z M119.2 360.8L121.5 362.0L122.5 364.1L121.8 366.6L121.0 367.7L118.3 368.7L114.1 367.6L113.5 366.4L115.4 362.9L116.8 363.3L117.5 362.4L118.9 362.3L119.2 360.8Z M249.9 359.7L250.0 361.1L252.1 361.2L253.6 362.7L253.6 365.5L251.8 364.9L251.6 363.6L247.4 363.0L248.9 359.6L249.9 359.7Z M131.1 355.9L132.4 356.5L131.0 360.7L129.6 362.8L129.0 359.8L130.0 356.7L131.1 355.9Z M124.8 352.0L126.4 352.0L127.8 353.2L129.0 355.9L128.0 359.8L126.7 360.6L124.0 359.3L124.9 357.7L124.8 354.5L123.4 355.0L122.0 354.5L123.4 352.8L124.8 352.0Z M125.8 349.0L127.5 349.2L130.1 350.9L129.7 352.2L126.0 351.3L124.8 349.6L125.8 349.0Z M127.0 340.7L125.7 341.3L124.4 343.4L123.8 345.3L123.6 348.7L121.4 349.6L120.0 348.8L118.1 348.7L117.6 346.4L118.1 344.7L121.0 343.8L123.6 340.8L127.0 340.7Z M237.5 324.8L238.9 328.7L240.0 329.3L240.7 331.7L240.9 336.5L246.6 342.1L246.6 344.6L248.5 346.7L249.9 347.1L250.2 348.6L252.4 349.7L252.6 351.7L253.8 352.9L253.1 355.7L252.1 356.7L251.7 357.9L249.2 359.1L247.0 361.2L246.3 362.8L242.3 365.5L240.6 362.7L238.5 362.4L240.3 365.0L238.4 366.7L240.1 369.1L242.6 370.9L244.0 369.6L244.7 370.3L246.9 368.2L249.7 368.6L251.9 367.6L252.9 368.1L252.5 372.7L251.4 375.4L250.6 376.2L251.3 377.4L250.9 380.0L247.3 381.6L245.6 379.6L243.7 378.2L242.3 382.1L241.1 383.4L241.0 384.7L242.4 388.7L240.8 389.4L238.4 388.2L236.9 389.0L235.4 387.1L235.4 384.6L236.6 380.8L237.6 380.3L238.4 378.0L237.6 377.6L235.9 373.2L233.3 372.9L234.4 370.8L233.2 369.1L232.5 366.3L231.6 366.7L229.3 369.6L223.7 371.5L225.2 372.8L223.2 374.2L222.6 375.9L223.7 377.0L223.4 378.1L221.5 379.5L222.9 382.4L227.7 384.0L227.5 386.3L229.7 386.2L229.4 387.9L230.4 388.1L231.9 394.0L230.4 395.3L228.0 394.8L227.1 395.4L224.5 394.1L223.2 395.0L224.2 396.9L226.2 397.8L225.4 399.8L223.7 402.4L222.0 402.6L221.8 404.2L218.2 405.4L218.8 408.1L217.5 408.5L214.8 405.0L213.3 404.5L214.5 403.1L212.5 401.0L208.7 400.8L207.6 399.7L205.6 400.7L203.0 400.5L202.0 400.0L201.1 398.3L201.2 397.1L203.7 394.7L205.8 393.6L205.9 390.6L208.0 388.5L208.6 390.4L210.2 389.0L210.6 385.5L212.0 382.5L214.1 381.6L214.7 383.7L214.2 386.1L217.0 386.9L217.2 385.3L218.4 382.7L217.7 378.5L216.1 378.7L215.2 380.6L213.5 379.6L212.8 380.4L211.0 377.0L208.7 379.9L207.9 383.0L206.5 384.3L203.4 384.1L202.4 383.3L200.8 385.8L197.8 387.1L196.6 389.1L192.0 391.8L193.1 392.7L191.9 393.7L191.0 396.0L191.5 399.0L190.2 398.7L189.2 399.8L190.3 401.2L189.5 402.7L190.6 404.0L188.8 405.7L187.5 407.8L186.6 407.4L182.8 407.0L183.6 409.7L180.7 407.9L178.3 407.8L176.0 406.0L176.2 403.9L175.7 401.6L176.1 399.7L176.2 396.1L174.6 392.9L174.1 396.7L174.3 397.5L173.6 400.3L173.5 403.4L172.2 404.0L172.7 405.5L171.1 408.1L168.8 408.6L167.5 409.9L165.2 410.4L162.6 412.3L162.8 416.5L161.4 417.6L161.5 419.8L160.1 420.2L157.9 420.1L156.9 421.8L154.7 422.3L154.3 420.3L155.5 418.8L154.9 416.2L151.9 416.5L151.9 414.2L153.0 413.5L152.6 412.1L154.7 411.1L154.0 409.9L152.5 409.1L151.5 409.9L150.1 407.7L150.8 406.5L149.9 405.1L151.1 402.1L150.3 399.7L148.1 398.5L147.9 397.5L145.7 398.6L144.0 396.8L142.6 397.0L140.4 395.8L138.9 396.4L138.2 394.1L136.1 393.5L136.6 390.3L135.5 389.9L134.9 387.4L134.3 387.0L134.5 384.1L135.8 382.4L135.8 380.8L136.7 377.9L137.8 377.5L140.5 379.8L141.7 383.2L140.9 384.0L141.1 386.0L143.1 389.3L143.7 391.4L148.3 394.1L147.8 391.9L143.5 389.0L142.3 385.8L141.2 384.9L143.1 383.6L144.7 380.5L143.0 379.9L144.0 378.4L144.0 377.1L149.4 375.5L148.8 373.9L145.7 375.5L143.1 375.7L142.6 374.7L143.2 372.6L144.6 370.3L146.1 368.9L145.2 367.2L145.7 366.1L144.8 365.2L145.9 363.1L144.9 362.3L144.6 359.7L145.1 358.3L143.9 357.4L143.0 361.5L141.1 362.8L140.1 362.3L139.4 360.0L137.4 357.9L138.3 355.9L140.3 357.4L142.4 355.9L141.2 354.3L144.7 352.2L144.1 350.0L141.8 350.8L141.2 347.8L140.0 346.0L137.8 350.0L137.1 348.8L134.7 349.5L135.8 351.0L134.3 353.4L132.0 352.3L132.7 350.3L131.7 349.0L128.8 349.0L126.9 348.1L127.4 344.6L129.2 343.7L132.5 345.1L133.5 344.0L134.4 340.9L135.6 340.5L139.7 341.6L141.3 340.0L141.2 343.5L140.5 345.7L143.1 347.7L145.3 347.2L146.1 348.4L145.5 351.4L148.8 349.2L149.6 347.5L148.7 346.5L150.3 345.7L149.2 344.4L147.1 344.2L145.8 341.5L142.6 338.5L140.9 336.0L138.3 337.4L137.6 332.7L138.6 330.0L139.6 330.2L139.6 326.8L142.3 326.7L143.8 325.1L143.9 322.9L145.4 319.0L146.0 315.1L147.3 313.3L149.3 313.1L151.7 313.7L152.5 314.9L151.9 317.4L155.0 320.8L154.8 323.1L155.8 324.9L157.4 324.3L160.5 325.1L159.7 323.3L161.5 322.2L163.1 323.6L164.7 323.7L166.4 320.7L168.9 320.9L169.3 319.4L170.5 319.4L171.4 318.3L171.3 316.5L173.0 313.8L172.7 311.1L174.0 309.6L177.8 309.4L178.8 307.7L180.7 309.6L182.1 310.1L184.9 312.0L184.4 312.8L185.3 314.4L186.9 315.4L187.2 316.5L189.5 316.5L190.6 315.7L190.1 313.4L193.4 310.4L195.1 309.7L195.3 312.5L196.2 313.0L195.7 316.1L194.8 317.0L196.0 318.2L196.8 317.5L197.9 319.3L197.5 322.1L196.5 321.8L196.0 323.9L197.2 324.0L201.4 325.7L203.8 324.2L205.5 322.5L208.1 324.1L209.2 324.1L209.8 322.1L212.8 324.5L214.9 324.3L216.2 325.3L220.2 323.6L222.4 325.3L226.1 319.9L229.2 319.2L231.5 320.0L233.8 322.1L237.5 324.8Z M185.2 329.6L187.0 330.3L187.1 331.4L190.5 336.6L192.5 336.5L194.0 338.4L193.0 339.6L193.1 342.6L191.4 345.5L189.8 345.9L188.6 347.5L187.1 347.4L186.3 345.9L182.4 347.4L181.1 347.0L178.3 349.5L176.4 348.7L175.1 349.5L173.8 345.8L172.1 344.3L168.0 343.8L167.3 344.4L165.2 343.0L165.4 338.7L166.7 338.2L165.8 336.1L167.3 335.9L168.0 333.8L169.2 334.5L170.4 334.1L170.5 332.7L171.8 330.3L174.0 330.1L173.3 332.0L177.2 333.5L179.8 332.4L182.6 330.5L183.8 330.8L185.2 329.6Z', label: [189.0, 360.3] },
    { key: '경상·부산', d: 'M383.6 291.8L380.7 290.5L376.1 289.0L372.1 292.0L368.8 291.5L368.3 290.3L369.0 287.9L368.3 286.9L366.7 286.7L364.6 285.0L361.0 285.6L359.8 284.7L359.0 285.9L355.4 286.9L353.9 288.9L353.8 291.0L354.3 292.8L352.2 291.9L348.7 294.8L347.1 296.0L343.6 293.4L341.6 293.1L338.5 294.7L337.1 297.0L335.5 297.0L332.9 297.9L331.8 300.0L329.8 299.8L327.0 298.6L325.3 298.8L324.4 297.2L321.8 296.9L317.8 298.6L316.1 298.0L314.0 295.3L312.3 294.4L312.4 291.8L311.5 288.8L312.9 285.2L315.7 283.3L318.6 283.5L318.1 284.6L319.1 286.7L320.2 286.5L322.3 285.1L323.8 285.0L324.4 283.9L324.7 281.5L323.7 278.4L326.3 276.8L325.8 274.9L329.1 271.9L330.0 269.3L329.5 266.3L328.1 265.0L328.6 263.5L328.1 262.3L328.7 260.9L327.5 259.6L327.1 257.7L324.3 256.7L318.6 257.5L316.5 260.2L313.8 261.0L311.6 260.5L312.2 263.9L311.3 266.1L308.9 268.1L307.5 268.2L306.9 267.1L307.6 264.3L304.9 264.4L303.1 265.7L301.9 268.8L300.5 271.1L300.9 272.6L303.4 272.5L306.3 273.4L307.7 274.8L307.0 276.6L303.2 276.5L302.2 277.8L300.6 281.0L301.1 282.7L304.2 284.6L304.2 286.8L303.0 287.7L298.5 286.3L297.8 286.8L298.2 288.9L300.2 291.4L301.9 292.7L300.5 295.5L299.4 295.6L298.1 292.6L294.3 291.4L292.2 291.7L290.8 292.6L289.4 291.3L288.8 292.8L286.1 292.5L284.9 291.1L283.2 291.5L283.2 289.6L284.5 289.6L286.2 288.6L286.2 284.9L285.1 281.8L283.3 281.0L282.3 278.8L280.5 278.4L279.9 277.0L280.1 275.3L275.9 273.5L274.4 274.6L272.9 274.0L271.4 274.6L270.2 273.8L269.3 271.9L268.2 272.5L266.6 271.5L265.2 272.0L265.0 269.9L263.9 268.6L262.1 269.1L261.5 268.4L261.7 266.4L261.2 265.1L263.3 263.8L262.2 259.6L260.7 258.4L260.8 256.0L262.9 254.4L263.9 252.9L265.4 253.2L267.4 251.5L267.1 249.0L267.9 246.7L269.4 245.7L270.1 243.4L268.5 240.0L269.3 238.8L271.5 238.0L273.4 239.4L274.5 238.7L274.4 237.4L272.8 234.9L274.1 233.4L271.2 231.9L269.0 232.6L267.9 233.9L266.5 233.4L265.0 231.3L262.0 229.9L261.1 231.6L258.8 231.5L258.0 228.3L258.9 226.3L261.2 224.9L261.9 223.6L260.5 219.0L261.3 217.4L260.5 215.9L261.3 213.7L261.1 211.8L263.2 209.1L262.7 207.5L260.6 206.2L260.6 204.6L259.6 203.3L256.7 203.0L254.6 201.1L256.7 199.0L258.7 199.0L258.6 197.0L259.7 196.9L260.6 194.9L261.8 197.4L265.1 198.5L265.6 195.3L265.2 194.0L261.6 191.4L265.1 191.2L265.1 190.0L266.4 188.8L267.4 187.0L269.4 188.9L270.6 189.0L272.2 188.1L274.2 189.8L276.0 189.9L275.8 188.5L273.0 186.0L274.7 181.6L275.0 179.4L277.0 180.6L278.8 180.4L279.2 179.1L281.3 177.7L283.3 179.0L287.5 179.5L287.1 176.3L288.7 176.4L289.3 173.9L292.5 175.5L293.6 177.6L295.5 179.5L296.5 179.3L299.1 180.9L300.2 179.6L303.3 179.9L305.5 176.2L305.4 174.7L303.6 173.6L304.8 171.1L304.9 168.6L306.3 168.0L306.6 166.7L310.5 163.9L310.6 162.9L312.9 162.4L315.0 160.1L314.5 158.6L316.0 157.4L319.6 157.9L321.3 155.3L324.2 156.5L325.1 157.7L327.8 157.8L329.1 158.9L329.9 158.3L329.1 156.1L330.1 155.5L331.7 153.2L333.5 154.2L335.0 154.1L336.5 156.6L338.8 157.3L340.4 157.3L342.4 152.8L344.2 152.5L345.4 154.2L347.2 153.5L353.5 155.1L354.4 152.7L356.0 152.0L359.5 153.8L363.7 157.7L366.6 157.4L366.1 154.6L368.0 152.4L369.2 151.8L369.7 150.4L371.5 150.6L372.2 149.3L375.0 147.6L376.9 147.5L378.2 150.1L378.1 152.0L380.1 154.2L381.8 155.5L380.8 156.6L380.5 159.3L381.2 161.1L380.4 163.6L381.2 166.4L381.4 171.6L380.9 172.4L382.0 176.3L384.2 179.5L384.6 182.1L385.9 184.0L385.0 185.0L385.7 187.4L385.4 188.3L385.6 190.7L384.8 191.9L382.6 193.5L380.6 198.1L380.5 200.8L381.5 203.2L382.9 204.9L383.3 209.6L382.4 211.5L382.7 213.5L382.5 216.8L381.7 219.0L379.4 222.8L378.1 226.0L378.3 227.0L377.7 230.3L378.2 231.6L377.6 233.6L378.5 234.9L378.5 237.6L377.6 238.1L377.9 239.8L379.1 240.8L379.7 242.2L379.5 245.1L382.9 248.5L381.1 249.6L381.3 250.7L378.2 252.3L377.8 253.3L378.4 255.2L381.0 256.9L382.0 258.4L383.7 258.9L385.5 256.9L387.7 255.7L387.8 254.6L390.1 252.6L391.2 249.9L392.9 250.7L394.0 256.2L393.7 257.4L391.9 259.0L391.7 261.2L390.2 264.3L389.0 265.2L389.6 267.2L389.1 270.4L389.7 271.3L388.2 275.1L388.6 275.9L386.9 278.7L387.3 280.2L386.4 284.3L385.4 286.7L385.6 288.4L383.6 291.8Z M288.9 388.3L291.1 388.8L292.1 391.3L289.4 391.0L287.9 389.7L288.9 388.3Z M308.2 372.4L309.0 375.6L310.1 377.1L308.8 378.0L307.2 377.6L307.3 376.2L306.4 375.1L308.2 372.4Z M288.9 370.0L291.0 372.1L289.7 373.9L287.1 373.2L286.0 371.6L287.3 370.2L288.9 370.0Z M285.7 368.1L286.9 368.8L285.7 371.0L284.6 371.3L283.5 369.8L283.7 368.7L285.7 368.1Z M273.0 362.4L273.3 364.4L275.7 367.1L275.1 369.4L275.4 371.0L272.4 369.4L272.2 370.1L269.4 370.4L268.0 369.7L267.4 367.2L268.7 366.2L270.1 363.3L271.0 362.3L273.0 362.4Z M262.3 359.8L264.0 360.4L265.0 362.8L264.4 364.3L262.5 366.9L264.5 370.9L266.0 371.3L266.9 373.4L269.7 370.7L273.0 370.9L275.2 371.8L275.2 373.9L274.4 374.4L274.9 379.1L272.5 381.7L271.5 381.2L269.3 382.5L267.0 382.6L266.2 380.4L266.5 376.1L264.9 376.2L263.0 377.2L263.6 380.0L261.6 381.4L260.1 381.0L259.2 379.3L257.7 378.7L258.9 376.8L257.5 373.6L255.8 370.5L255.3 368.3L256.9 366.7L257.2 364.5L258.8 364.0L259.1 361.7L260.3 360.1L262.3 359.8Z M323.5 350.7L324.6 351.6L326.0 351.5L326.8 352.8L325.3 354.0L324.7 356.6L327.2 359.7L326.6 360.7L326.9 362.8L326.4 364.2L324.8 365.2L326.2 366.7L327.8 365.1L328.4 367.3L325.2 370.0L328.2 374.6L325.8 374.4L325.8 372.7L324.4 373.2L323.0 372.6L322.5 374.6L323.1 375.3L320.2 377.4L321.4 379.4L322.6 379.1L323.8 379.9L319.1 380.4L319.8 381.7L318.1 383.4L315.7 382.0L317.5 381.0L317.7 380.1L315.5 379.6L314.4 377.2L312.8 376.3L312.4 375.0L315.6 374.4L316.1 373.7L316.2 370.8L315.5 368.7L312.9 370.6L310.7 373.1L309.6 370.7L308.0 370.0L307.3 366.5L309.2 363.7L310.7 363.3L311.6 361.9L313.2 363.4L315.9 362.9L317.1 364.1L318.2 364.1L317.0 360.7L316.1 359.8L318.8 358.2L320.9 358.2L321.2 356.6L318.9 355.9L319.7 353.7L320.9 352.8L321.4 355.8L322.5 354.0L323.5 350.7Z M299.4 295.6L300.2 296.1L304.1 294.5L305.3 293.0L308.3 293.3L309.9 292.9L310.2 289.5L311.5 288.8L312.4 291.8L312.3 294.4L314.0 295.3L316.1 298.0L317.8 298.6L321.8 296.9L324.4 297.2L325.3 298.8L327.0 298.6L329.8 299.8L331.8 300.0L332.9 297.9L335.5 297.0L337.1 297.0L338.5 294.7L341.6 293.1L343.6 293.4L347.1 296.0L348.7 294.8L350.1 295.3L350.5 296.6L350.0 298.2L348.1 299.7L346.2 300.5L348.0 303.6L350.3 303.9L356.8 306.9L357.0 308.3L359.4 311.3L361.0 312.6L362.4 312.9L363.8 312.2L365.6 315.1L364.3 317.2L363.6 319.8L362.1 320.7L360.1 319.5L358.4 321.3L357.2 324.8L355.4 325.4L354.2 326.6L353.2 326.1L352.4 327.6L349.5 328.2L348.3 332.0L342.5 333.7L339.4 334.0L338.4 335.1L339.2 337.0L338.0 338.5L336.3 339.3L332.4 339.4L333.0 340.9L335.4 342.1L336.2 344.3L334.6 345.1L333.0 345.9L331.2 344.7L327.7 345.8L325.3 344.5L324.2 340.1L322.2 342.0L320.0 340.2L318.3 340.6L316.8 338.0L316.2 334.4L314.5 336.8L317.3 341.7L317.5 344.5L319.1 345.9L320.1 348.1L317.6 349.3L315.5 349.6L314.2 347.9L314.3 346.6L312.1 343.8L310.9 345.2L308.6 344.3L306.9 345.2L306.5 347.7L304.8 347.7L303.8 349.3L302.5 348.6L300.1 349.9L300.8 351.2L305.2 349.6L305.4 347.8L308.1 348.4L307.2 350.6L309.7 353.2L307.8 355.3L306.6 355.8L304.7 355.2L304.8 358.2L304.1 358.7L304.3 361.2L303.3 364.7L304.1 366.4L305.6 362.7L307.0 365.4L306.0 366.5L305.7 369.4L303.5 370.7L304.9 371.3L304.9 373.6L304.4 375.9L303.6 377.2L302.2 377.5L300.8 374.9L299.8 374.3L300.0 372.4L296.9 371.1L298.4 370.1L299.8 371.4L299.9 368.9L301.2 367.7L299.7 366.0L298.8 367.1L295.6 365.8L293.7 364.0L294.5 363.4L298.2 363.4L297.5 361.1L296.5 359.9L293.8 360.8L293.9 363.1L292.5 363.8L291.2 363.0L291.5 361.0L289.3 360.0L285.7 360.7L286.3 362.0L285.8 363.0L286.2 364.8L284.2 364.7L279.9 363.8L276.4 362.0L274.7 361.5L272.8 358.8L274.5 356.7L273.5 354.5L274.3 353.0L272.5 351.4L271.1 352.3L271.8 353.8L271.6 355.3L269.6 355.6L269.1 356.7L267.4 355.7L266.4 356.8L265.1 355.3L264.8 353.3L262.9 357.5L262.9 358.6L260.7 359.7L257.7 359.4L253.7 360.4L252.1 357.2L253.1 355.7L253.8 352.9L252.6 351.7L252.4 349.7L250.2 348.6L249.9 347.1L248.5 346.7L246.6 344.6L246.6 342.1L240.9 336.5L240.7 331.7L240.0 329.3L238.9 328.7L237.5 324.8L238.6 324.5L240.8 322.5L241.0 321.4L240.0 319.3L242.4 315.5L244.1 314.4L244.5 311.4L242.7 311.2L242.0 310.0L242.1 308.4L243.3 307.7L241.3 304.0L241.1 303.1L238.5 301.1L238.2 300.1L240.0 298.2L240.2 296.0L241.4 295.0L240.8 292.6L241.4 290.7L242.3 290.0L242.7 287.2L244.0 286.1L244.0 281.4L247.1 278.5L248.6 277.7L250.6 273.2L252.7 273.7L253.9 272.4L255.5 272.2L257.2 270.7L258.0 271.0L258.8 268.8L261.7 266.4L261.5 268.4L262.1 269.1L263.9 268.6L265.0 269.9L265.2 272.0L266.6 271.5L268.2 272.5L269.3 271.9L270.2 273.8L271.4 274.6L272.9 274.0L274.4 274.6L275.9 273.5L280.1 275.3L279.9 277.0L280.5 278.4L282.3 278.8L283.3 281.0L285.1 281.8L286.2 284.9L286.2 288.6L284.5 289.6L283.2 289.6L283.2 291.5L284.9 291.1L286.1 292.5L288.8 292.8L289.4 291.3L290.8 292.6L292.2 291.7L294.3 291.4L298.1 292.6L299.4 295.6Z M372.2 322.8L369.2 323.8L368.8 327.4L367.5 329.1L368.2 330.8L366.7 333.9L366.0 336.6L364.0 337.4L363.6 339.0L359.1 339.8L357.9 341.7L358.5 344.0L358.0 345.0L355.9 345.0L353.7 344.2L353.6 342.7L352.4 342.7L351.7 344.2L353.8 345.3L354.7 347.7L356.0 348.8L355.0 349.7L351.2 346.4L350.2 348.6L348.6 349.9L347.1 350.0L345.9 351.4L344.6 347.1L342.3 346.2L341.6 346.9L335.6 346.8L336.8 349.6L336.7 351.4L335.7 353.3L333.3 352.6L333.8 350.7L332.6 349.4L334.5 348.7L335.3 347.6L334.6 345.1L336.2 344.3L335.4 342.1L333.0 340.9L332.4 339.4L336.3 339.3L338.0 338.5L339.2 337.0L338.4 335.1L339.4 334.0L342.5 333.7L348.3 332.0L349.5 328.2L352.4 327.6L353.2 326.1L354.2 326.6L355.4 325.4L357.2 324.8L358.4 321.3L360.1 319.5L362.1 320.7L363.6 319.8L364.3 317.2L365.5 318.1L369.2 317.3L370.6 319.6L370.3 321.6L372.2 322.8Z M311.5 288.8L310.2 289.5L309.9 292.9L308.3 293.3L305.3 293.0L304.1 294.5L300.2 296.1L299.4 295.6L300.5 295.5L301.9 292.7L300.2 291.4L298.2 288.9L297.8 286.8L298.5 286.3L303.0 287.7L304.2 286.8L304.2 284.6L301.1 282.7L300.6 281.0L302.2 277.8L303.2 276.5L307.0 276.6L307.7 274.8L306.3 273.4L303.4 272.5L300.9 272.6L300.5 271.1L301.9 268.8L303.1 265.7L304.9 264.4L307.6 264.3L306.9 267.1L307.5 268.2L308.9 268.1L311.3 266.1L312.2 263.9L311.6 260.5L313.8 261.0L316.5 260.2L318.6 257.5L324.3 256.7L327.1 257.7L327.5 259.6L328.7 260.9L328.1 262.3L328.6 263.5L328.1 265.0L329.5 266.3L330.0 269.3L329.1 271.9L325.8 274.9L326.3 276.8L323.7 278.4L324.7 281.5L324.4 283.9L323.8 285.0L322.3 285.1L320.2 286.5L319.1 286.7L318.1 284.6L318.6 283.5L315.7 283.3L312.9 285.2L311.5 288.8Z M383.6 291.8L382.9 293.8L384.6 296.3L384.8 298.1L383.8 299.4L384.3 300.7L383.3 304.2L382.8 307.7L378.5 308.7L375.8 311.3L376.9 312.0L376.8 314.9L375.4 318.3L376.5 320.3L373.7 321.2L372.2 322.8L370.3 321.6L370.6 319.6L369.2 317.3L365.5 318.1L364.3 317.2L365.6 315.1L363.8 312.2L362.4 312.9L361.0 312.6L359.4 311.3L357.0 308.3L356.8 306.9L350.3 303.9L348.0 303.6L346.2 300.5L348.1 299.7L350.0 298.2L350.5 296.6L350.1 295.3L348.7 294.8L352.2 291.9L354.3 292.8L353.8 291.0L353.9 288.9L355.4 286.9L359.0 285.9L359.8 284.7L361.0 285.6L364.6 285.0L366.7 286.7L368.3 286.9L369.0 287.9L368.3 290.3L368.8 291.5L372.1 292.0L376.1 289.0L380.7 290.5L383.6 291.8Z', label: [328.3, 224.9] },
    { key: '제주', d: 'M188.9 496.8L190.1 499.1L189.8 500.3L188.3 500.0L187.8 498.9L188.9 496.8Z M175.3 492.8L176.8 493.8L179.0 493.5L179.2 494.8L181.3 496.7L182.4 496.2L184.8 496.7L185.8 499.1L185.0 500.5L185.6 501.9L187.4 501.8L187.7 502.9L186.7 503.9L185.2 508.4L185.2 509.8L183.9 510.2L182.5 511.7L182.1 513.5L180.3 515.4L180.6 516.1L179.6 517.7L177.5 518.4L175.1 517.9L172.5 520.7L171.5 520.6L168.4 521.5L165.8 521.4L164.4 521.9L162.7 524.2L161.0 524.8L160.1 524.0L157.1 524.6L155.0 524.3L154.1 525.3L152.5 525.3L151.1 526.0L149.5 524.4L148.0 525.1L146.6 524.0L144.4 525.2L139.3 524.5L137.6 526.0L137.2 527.6L135.6 528.8L133.8 527.0L132.5 524.9L130.0 523.8L128.6 522.5L126.8 519.3L127.3 518.7L126.9 516.3L127.4 514.1L129.2 512.3L131.0 511.2L131.7 509.8L132.8 509.3L134.6 507.3L134.6 505.6L138.2 504.0L138.4 502.5L140.5 502.5L144.5 500.3L145.2 500.8L151.8 498.3L152.9 497.2L154.5 497.7L156.5 496.3L157.2 497.3L159.7 496.7L161.0 495.6L163.7 495.6L164.6 493.8L165.7 494.3L170.4 493.8L171.0 493.4L173.4 493.6L175.3 492.8Z', label: [157.6, 510.4] }
  ];

  // 권역별 핀 기준점 (카페의 region 값으로 찾습니다)
  var MAP_ANCHORS = {
    '연남': [186.4, 107.1],
    '망원': [184.6, 107.8],
    '합정': [185.5, 108.4],
    '샤로수길': [188.7, 115.3],
    '성수': [196.6, 108.9],
    '강남': [194.4, 113.4],
    '청담': [196.3, 111.0],
    '서촌': [189.9, 105.5],
    '북촌': [191.1, 105.2],
    '한남': [192.5, 109.9],
    '명동': [191.1, 107.0],
    '홍대': [186.3, 107.7],
    '분당': [201.5, 124.5],
    '판교': [200.9, 123.3],
    '행궁동': [193.3, 134.1],
    '일산': [174.3, 97.9],
    '양평': [219.5, 105.4],
    '송도': [165.7, 124.3],
    '개항장': [162.6, 115.9],
    '구월': [168.8, 118.9],
    '둔산': [221.9, 224.1],
    '유성': [218.8, 223.1],
    '대흥': [225.1, 226.8],
    '은행동': [225.1, 226.0],
    '도안': [219.4, 227.6],
    '원신흥': [216.4, 225.2],
    '갈마': [223.6, 225.6],
    '성안길': [230.5, 196.8],
    '청주': [230.4, 196.1],
    '천안': [200.8, 179.7],
    '공주': [201.6, 214.4],
    '안목': [344.4, 87.1],
    '초당': [341.3, 85.2],
    '춘천': [250.0, 72.6],
    '한옥마을': [204.2, 275.7],
    '객리단길': [203.9, 276.2],
    '담양': [191.5, 323.4],
    '여수': [250.8, 379.4],
    '광안리': [357.5, 339.5],
    '전포': [353.0, 338.9],
    '동성로': [317.1, 270.4],
    '황리단길': [364.7, 273.3],
    '애월': [140.0, 502.8],
    '성산': [182.9, 510.5]
  };

  CAFES.forEach(function (cafe) {
    var taste = CAFE_TASTE[cafe.id];
    if (taste) {
      cafe.moods = taste.moods || [];
      cafe.companions = taste.companions || [];
    }
    cafe.menu = CAFE_MENU[cafe.id] || [{ name: cafe.sig, price: cafe.price, photo: 'americano' }];
    cafe.menuCats = MENU_CATS[cafe.id] || ['커피'];
  });

  /* --- 예시 리뷰 (가상) --- */
  var SEED_REVIEWS = [
    { id: 'r01', cafeId: 'c12', nick: '카공러', rating: 4, purpose: '카공', text: '식물 가득한 집이 좋아서 찾아간 곳인데 기대 이상이었어요. 아메리카노에 어반 오믈렛까지 곁들이면 딱입니다. #테라스 #카공', createdAt: '2026-11-21T11:11:00' },
    { id: 'r02', cafeId: 'c12', nick: '인스타감성', rating: 5, purpose: '카공', text: '합정 골목에 있어 찾기 쉽고, 노트북 펴고 앉아 있기 좋았습니다. 어반 오믈렛도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-21T11:11:00' },
    { id: 'r03', cafeId: 'c12', nick: '커피콩', rating: 4, purpose: '카공', text: '아메리카노도 좋았고 어반 오믈렛도 무난했어요. 합정에서 노트북 펴고 앉아 있기 좋았습니다. #우드톤 #카공', createdAt: '2026-11-21T11:11:00' },
    { id: 'r04', cafeId: 'c2', nick: '달콤한하루', rating: 5, purpose: '카공', text: '연남에서 노트북 펴고 앉아 있기 좋았습니다. 아메리카노도 깔끔하고 스페셜티 로스터리도 그대로였어요. #카공 #조용한카공', createdAt: '2026-11-22T12:22:00' },
    { id: 'r05', cafeId: 'c2', nick: '조용한오후', rating: 5, purpose: '카공', text: '아메리카노 마시러 다시 들렀어요. 노트북 펴고 앉아 있기 좋았습니다. 클래식 티라미수도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-22T12:22:00' },
    { id: 'r06', cafeId: 'c2', nick: '주말나들이', rating: 4, purpose: '카공', text: '주말에 다시 다녀왔는데 스페셜티 로스터리는 여전했고 아메리카노 맛도 그대로였습니다. #카공 #조용한카공', createdAt: '2026-11-22T12:22:00' },
    { id: 'r07', cafeId: 'c48', nick: '필름러버', rating: 5, purpose: '감성샷', text: '매장에 들어서자마자 시나모롤 천지라 사진부터 찍게 돼요. 컵케이크랑 피치소다 마셨는데 달콤하고 귀여웠습니다. #감성샷 #캐릭터카페', createdAt: '2026-12-06T13:21:00' },
    { id: 'r08', cafeId: 'c48', nick: '빈티지러버', rating: 4, purpose: '감성샷', text: '홍대 AK플라자 2층이라 찾기 쉽고, 시나모롤 컵케이크가 포인트예요. 1인 1메뉴 주문이라 참고하세요.', createdAt: '2026-12-06T13:21:00' },
    { id: 'r09', cafeId: 'c49', nick: '말차한잔', rating: 5, purpose: '휴식', text: '3단 트레이에 스콘·샌드위치·디저트가 담겨 나오고 마리아쥬 프레르 티를 골라 마셨어요. 오이 샌드위치가 생각보다 맛있고, 오후 햇살이 드는 창가 자리가 예뻐요. #유럽풍 #애프터눈티', createdAt: '2026-12-07T14:28:00' },
    { id: 'r10', cafeId: 'c49', nick: '기말생', rating: 4, purpose: '휴식', text: '연남동 끝자락이라 조용하고 좋아요. 세트는 예약하고 가는 걸 추천합니다.', createdAt: '2026-12-07T14:28:00' },
    { id: 'r11', cafeId: 'c6', nick: '골목탐험가', rating: 5, purpose: '휴식', text: '책과 빵이 좋아서 찾아간 곳인데 기대 이상이었어요. 공명라떼에 무화과 휘낭시에까지 곁들이면 딱입니다. #우드톤 #휴식', createdAt: '2026-11-25T15:55:00' },
    { id: 'r12', cafeId: 'c6', nick: '사진쟁이', rating: 5, purpose: '휴식', text: '처음엔 책과 빵 때문에 갔는데, 무화과 휘낭시에가 생각보다 좋았습니다. 게다가 자리 간격이 넓어 조용합니다.', createdAt: '2026-11-25T15:55:00' },
    { id: 'r13', cafeId: 'c6', nick: '휴식러', rating: 5, purpose: '휴식', text: '공명라떼도 좋았고 무화과 휘낭시에도 무난했어요. 망원에서 조용히 쉬다 오기 좋았습니다. #조용한카공 #휴식', createdAt: '2026-11-25T15:55:00' },
    { id: 'r14', cafeId: 'c17', nick: '디저트헌터', rating: 5, purpose: '휴식', text: '샤로수길에서 조용히 쉬다 오기 좋았습니다. 커볶라떼도 깔끔하고 동네 로스터리도 그대로였어요. #휴식 #조용한카공', createdAt: '2026-11-26T16:06:00' },
    { id: 'r15', cafeId: 'c17', nick: '동네주민', rating: 4, purpose: '휴식', text: '샤로수길 골목에 있어 찾기 쉽고, 조용히 쉬다 오기 좋았습니다. 아메리카노도 괜찮았는데 자리 간격이 넓어 조용합니다.', createdAt: '2026-11-26T16:06:00' },
    { id: 'r16', cafeId: 'c17', nick: '카페투어', rating: 5, purpose: '휴식', text: '주말에 다시 다녀왔는데 동네 로스터리는 여전했고 커볶라떼 맛도 그대로였습니다. #휴식 #조용한카공', createdAt: '2026-11-26T16:06:00' },
    { id: 'r17', cafeId: 'c1', nick: '오후세시', rating: 4, purpose: '감성샷', text: '사진 찍기 좋은 자리가 많아요. 서울숲 뷰, 블루리본 모두 그대로였고 스윗라떼도 맛있습니다. #감성샷 #햇살맛집', createdAt: '2026-11-27T17:17:00' },
    { id: 'r18', cafeId: 'c1', nick: '무드메이커', rating: 5, purpose: '감성샷', text: '성수 골목에 있어 찾기 쉽고, 사진 찍으러 가기 좋았습니다. 쑥라떼도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-27T17:17:00' },
    { id: 'r19', cafeId: 'c1', nick: '카공러', rating: 4, purpose: '감성샷', text: '스윗라떼도 좋았고 쑥라떼도 무난했어요. 성수에서 사진 찍으러 가기 좋았습니다. #햇살맛집 #감성샷', createdAt: '2026-11-27T17:17:00' },
    { id: 'r20', cafeId: 'c13', nick: '인스타감성', rating: 5, purpose: '감성샷', text: '딸기 생크림 케이크가 좋았어요. 공장 개조 갤러리가 분위기를 만들어 줘서 성수에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #빈티지 #감성샷', createdAt: '2026-11-28T18:28:00' },
    { id: 'r21', cafeId: 'c13', nick: '커피콩', rating: 5, purpose: '감성샷', text: '딸기 생크림 케이크 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 크루아상 딸기생크림도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-28T18:28:00' },
    { id: 'r22', cafeId: 'c13', nick: '달콤한하루', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 공장 개조 갤러리는 여전했고 딸기 생크림 케이크 맛도 그대로였습니다. #감성샷 #우드톤', createdAt: '2026-11-28T18:28:00' },
    { id: 'r23', cafeId: 'c7', nick: '조용한오후', rating: 4, purpose: '감성샷', text: '팡도르가 좋아서 찾아간 곳인데 기대 이상이었어요. 팡도르에 아메리카노까지 곁들이면 딱입니다. #모던 #감성샷', createdAt: '2026-11-20T10:39:00' },
    { id: 'r24', cafeId: 'c7', nick: '주말나들이', rating: 4, purpose: '감성샷', text: '팡도르 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 아메리카노도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-20T10:39:00' },
    { id: 'r25', cafeId: 'c7', nick: '필름러버', rating: 5, purpose: '감성샷', text: '팡도르도 좋았고 아메리카노도 무난했어요. 성수에서 사진 찍으러 가기 좋았습니다. #빈티지 #감성샷', createdAt: '2026-11-20T10:39:00' },
    { id: 'r26', cafeId: 'c3', nick: '빈티지러버', rating: 5, purpose: '감성샷', text: '강남에서 사진 찍으러 가기 좋았습니다. 딸기 생크림 케이크도 깔끔하고 꽃과 케이크도 그대로였어요. #감성샷 #햇살맛집', createdAt: '2026-11-21T11:50:00' },
    { id: 'r27', cafeId: 'c3', nick: '말차한잔', rating: 4, purpose: '감성샷', text: '처음엔 꽃과 케이크 때문에 갔는데, 까치 라떼가 생각보다 좋았습니다. 다만 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-21T11:50:00' },
    { id: 'r28', cafeId: 'c3', nick: '기말생', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 꽃과 케이크는 여전했고 딸기 생크림 케이크 맛도 그대로였습니다. #감성샷 #햇살맛집', createdAt: '2026-11-21T11:50:00' },
    { id: 'r29', cafeId: 'c9', nick: '골목탐험가', rating: 5, purpose: '디저트', text: '사진 찍기 좋은 자리가 많아요. 프렌치 베이커리, 핑크 인테리어 모두 그대로였고 밀페이로얄도 맛있습니다. #디저트 #유럽풍', createdAt: '2026-11-22T12:01:00' },
    { id: 'r30', cafeId: 'c9', nick: '사진쟁이', rating: 5, purpose: '디저트', text: '처음엔 프렌치 베이커리 때문에 갔는데, 마카롱가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-22T12:01:00' },
    { id: 'r31', cafeId: 'c9', nick: '휴식러', rating: 5, purpose: '디저트', text: '밀페이로얄도 좋았고 마카롱도 무난했어요. 청담에서 디저트 먹으러 가기 좋았습니다. #유럽풍 #디저트', createdAt: '2026-11-22T12:01:00' },
    { id: 'r32', cafeId: 'c10', nick: '디저트헌터', rating: 5, purpose: '휴식', text: '떡카스테라 한과세트가 좋았어요. 북촌 전통찻집이 분위기를 만들어 줘서 북촌에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #한옥카페 #휴식', createdAt: '2026-11-23T13:12:00' },
    { id: 'r33', cafeId: 'c10', nick: '동네주민', rating: 4, purpose: '휴식', text: '북촌 골목에 있어 찾기 쉽고, 조용히 쉬다 오기 좋았습니다. 커피도 괜찮았는데 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-23T13:12:00' },
    { id: 'r34', cafeId: 'c10', nick: '카페투어', rating: 5, purpose: '휴식', text: '주말에 다시 다녀왔는데 북촌 전통찻집는 여전했고 떡카스테라 한과세트 맛도 그대로였습니다. #휴식 #조용한카공', createdAt: '2026-11-23T13:12:00' },
    { id: 'r35', cafeId: 'c4', nick: '오후세시', rating: 4, purpose: '휴식', text: '한옥 로스터리가 좋아서 찾아간 곳인데 기대 이상이었어요. 아메리카노에 아마레또 라떼까지 곁들이면 딱입니다. #조용한카공 #휴식', createdAt: '2026-11-24T14:23:00' },
    { id: 'r36', cafeId: 'c4', nick: '무드메이커', rating: 5, purpose: '휴식', text: '서촌 골목에 있어 찾기 쉽고, 조용히 쉬다 오기 좋았습니다. 아마레또 라떼도 괜찮았는데 자리 간격이 넓어 조용합니다.', createdAt: '2026-11-24T14:23:00' },
    { id: 'r37', cafeId: 'c4', nick: '카공러', rating: 4, purpose: '휴식', text: '아메리카노도 좋았고 아마레또 라떼도 무난했어요. 서촌에서 조용히 쉬다 오기 좋았습니다. #한옥카페 #휴식', createdAt: '2026-11-24T14:23:00' },
    { id: 'r41', cafeId: 'c16', nick: '조용한오후', rating: 4, purpose: '카공', text: '사진 찍기 좋은 자리가 많아요. 호주식 카푸치노, 로스터리 모두 그대로였고 플랫화이트도 맛있습니다. #카공 #모던', createdAt: '2026-11-26T16:45:00' },
    { id: 'r42', cafeId: 'c16', nick: '주말나들이', rating: 4, purpose: '카공', text: '플랫화이트 마시러 다시 들렀어요. 노트북 펴고 앉아 있기 좋았습니다. 아메리카노도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-26T16:45:00' },
    { id: 'r43', cafeId: 'c16', nick: '필름러버', rating: 5, purpose: '카공', text: '플랫화이트도 좋았고 아메리카노도 무난했어요. 한남에서 노트북 펴고 앉아 있기 좋았습니다. #모던 #카공', createdAt: '2026-11-26T16:45:00' },
    { id: 'r44', cafeId: 'c5', nick: '빈티지러버', rating: 5, purpose: '감성샷', text: '초코타자기가 좋았어요. 레트로 소품이 분위기를 만들어 줘서 한남에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #빈티지 #감성샷', createdAt: '2026-11-27T17:56:00' },
    { id: 'r45', cafeId: 'c5', nick: '말차한잔', rating: 4, purpose: '감성샷', text: '처음엔 레트로 소품 때문에 갔는데, 바나나브레드가 생각보다 좋았습니다. 다만 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-27T17:56:00' },
    { id: 'r46', cafeId: 'c5', nick: '기말생', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 레트로 소품는 여전했고 초코타자기 맛도 그대로였습니다. #감성샷 #테라스', createdAt: '2026-11-27T17:56:00' },
    { id: 'r47', cafeId: 'c47', nick: '골목탐험가', rating: 5, purpose: '감성샷', text: '키티 얼굴 무스케이크가 너무 귀여워서 먹기 전에 한참 사진 찍었어요. 붉은 체크 테이블에 애플 에이드까지, 명동 들르면 꼭 다시 갈 것 같아요. #감성샷 #캐릭터카페', createdAt: '2026-12-06T11:59:00' },
    { id: 'r48', cafeId: 'c47', nick: '사진쟁이', rating: 4, purpose: '감성샷', text: '헬로키티 애플 젤리소다 색이 진짜 예뻐요. 2층 창가 자리에 앉으면 명동 골목이 내려다보입니다. 주말엔 웨이팅이 있어요.', createdAt: '2026-12-06T11:59:00' },
    { id: 'r49', cafeId: 'c18', nick: '휴식러', rating: 5, purpose: '디저트', text: '분당에서 디저트 먹으러 가기 좋았습니다. 카페라떼도 깔끔하고 운중저수지 뷰도 그대로였어요. #디저트 #오션뷰', createdAt: '2026-11-20T10:18:00' },
    { id: 'r50', cafeId: 'c18', nick: '디저트헌터', rating: 4, purpose: '디저트', text: '분당 골목에 있어 찾기 쉽고, 디저트 먹으러 가기 좋았습니다. 아메리카노도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-20T10:18:00' },
    { id: 'r51', cafeId: 'c18', nick: '동네주민', rating: 5, purpose: '디저트', text: '주말에 다시 다녀왔는데 운중저수지 뷰는 여전했고 카페라떼 맛도 그대로였습니다. #디저트 #오션뷰', createdAt: '2026-11-20T10:18:00' },
    { id: 'r52', cafeId: 'c19', nick: '카페투어', rating: 4, purpose: '카공', text: '사진 찍기 좋은 자리가 많아요. 판교역 1분, 서울 3대 크로아상 모두 그대로였고 크로아상도 맛있습니다. #카공 #모던', createdAt: '2026-11-21T11:29:00' },
    { id: 'r53', cafeId: 'c19', nick: '오후세시', rating: 5, purpose: '카공', text: '판교 골목에 있어 찾기 쉽고, 노트북 펴고 앉아 있기 좋았습니다. 뺑오쇼콜라도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-21T11:29:00' },
    { id: 'r54', cafeId: 'c19', nick: '무드메이커', rating: 4, purpose: '카공', text: '크로아상도 좋았고 뺑오쇼콜라도 무난했어요. 판교에서 노트북 펴고 앉아 있기 좋았습니다. #모던 #카공', createdAt: '2026-11-21T11:29:00' },
    { id: 'r55', cafeId: 'c20', nick: '카공러', rating: 5, purpose: '휴식', text: '홍차가 좋았어요. 한옥 다도가 분위기를 만들어 줘서 행궁동에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #한옥카페 #휴식', createdAt: '2026-11-22T12:40:00' },
    { id: 'r56', cafeId: 'c20', nick: '인스타감성', rating: 5, purpose: '휴식', text: '홍차 마시러 다시 들렀어요. 조용히 쉬다 오기 좋았습니다. 수제 디저트도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-22T12:40:00' },
    { id: 'r57', cafeId: 'c20', nick: '커피콩', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 한옥 다도는 여전했고 홍차 맛도 그대로였습니다. #휴식 #빈티지', createdAt: '2026-11-22T12:40:00' },
    { id: 'r58', cafeId: 'c21', nick: '달콤한하루', rating: 4, purpose: '감성샷', text: '루프탑 테라스가 좋아서 찾아간 곳인데 기대 이상이었어요. 파르코슈페너에 아메리카노까지 곁들이면 딱입니다. #햇살맛집 #감성샷', createdAt: '2026-11-23T13:51:00' },
    { id: 'r59', cafeId: 'c21', nick: '조용한오후', rating: 4, purpose: '감성샷', text: '파르코슈페너 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 아메리카노도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-23T13:51:00' },
    { id: 'r60', cafeId: 'c21', nick: '주말나들이', rating: 5, purpose: '감성샷', text: '파르코슈페너도 좋았고 아메리카노도 무난했어요. 일산에서 사진 찍으러 가기 좋았습니다. #테라스 #감성샷', createdAt: '2026-11-23T13:51:00' },
    { id: 'r61', cafeId: 'c22', nick: '필름러버', rating: 5, purpose: '휴식', text: '양평에서 조용히 쉬다 오기 좋았습니다. 아메리카노도 깔끔하고 북한강 뷰도 그대로였어요. #휴식 #우드톤', createdAt: '2026-11-24T14:02:00' },
    { id: 'r62', cafeId: 'c22', nick: '빈티지러버', rating: 4, purpose: '휴식', text: '처음엔 북한강 뷰 때문에 갔는데, 까눌레가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-24T14:02:00' },
    { id: 'r63', cafeId: 'c22', nick: '말차한잔', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 북한강 뷰는 여전했고 아메리카노 맛도 그대로였습니다. #휴식 #우드톤', createdAt: '2026-11-24T14:02:00' },
    { id: 'r64', cafeId: 'c23', nick: '기말생', rating: 5, purpose: '감성샷', text: '사진 찍기 좋은 자리가 많아요. 송도 1공구 로스터리, 스쿱 케이크 모두 그대로였고 블랙슈페너도 맛있습니다. #감성샷 #모던', createdAt: '2026-11-25T15:13:00' },
    { id: 'r65', cafeId: 'c23', nick: '골목탐험가', rating: 5, purpose: '감성샷', text: '처음엔 송도 1공구 로스터리 때문에 갔는데, 스쿱 케이크가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-25T15:13:00' },
    { id: 'r66', cafeId: 'c23', nick: '사진쟁이', rating: 5, purpose: '감성샷', text: '블랙슈페너도 좋았고 스쿱 케이크도 무난했어요. 송도에서 사진 찍으러 가기 좋았습니다. #모던 #감성샷', createdAt: '2026-11-25T15:13:00' },
    { id: 'r67', cafeId: 'c24', nick: '휴식러', rating: 5, purpose: '휴식', text: '너티 플레저가 좋았어요. 600평 북카페가 분위기를 만들어 줘서 송도에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #조용한카공 #휴식', createdAt: '2026-11-26T16:24:00' },
    { id: 'r68', cafeId: 'c24', nick: '디저트헌터', rating: 4, purpose: '휴식', text: '송도 골목에 있어 찾기 쉽고, 조용히 쉬다 오기 좋았습니다. 아이스 아메리카노도 괜찮았는데 자리 간격이 넓어 조용합니다.', createdAt: '2026-11-26T16:24:00' },
    { id: 'r69', cafeId: 'c24', nick: '동네주민', rating: 5, purpose: '휴식', text: '주말에 다시 다녀왔는데 600평 북카페는 여전했고 너티 플레저 맛도 그대로였습니다. #휴식 #모던', createdAt: '2026-11-26T16:24:00' },
    { id: 'r70', cafeId: 'c50', nick: '카페투어', rating: 5, purpose: '디저트', text: '토끼 모양 케이크에 멜론 파르페, 라떼까지 시켰어요. 파스텔 소품과 거울 포토존이 있어서 사진이 잘 나옵니다. #감성샷 #디저트', createdAt: '2026-12-07T11:55:00' },
    { id: 'r71', cafeId: 'c50', nick: '오후세시', rating: 4, purpose: '디저트', text: '송도 상가 1층이라 주차하기 편해요. 케이크 종류가 많아서 고르는 재미가 있습니다.', createdAt: '2026-12-07T11:55:00' },
    { id: 'r72', cafeId: 'c25', nick: '무드메이커', rating: 5, purpose: '휴식', text: '개항장에서 조용히 쉬다 오기 좋았습니다. 팥빙수도 깔끔하고 등록문화재 건물도 그대로였어요. #휴식 #빈티지', createdAt: '2026-11-28T18:46:00' },
    { id: 'r73', cafeId: 'c25', nick: '카공러', rating: 5, purpose: '휴식', text: '팥빙수 마시러 다시 들렀어요. 조용히 쉬다 오기 좋았습니다. 나가사키 카스텔라도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-28T18:46:00' },
    { id: 'r74', cafeId: 'c25', nick: '인스타감성', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 등록문화재 건물는 여전했고 팥빙수 맛도 그대로였습니다. #휴식 #빈티지', createdAt: '2026-11-28T18:46:00' },
    { id: 'r75', cafeId: 'c33', nick: '커피콩', rating: 4, purpose: '감성샷', text: '사진 찍기 좋은 자리가 많아요. 안목해변 루프탑, 전 층 오션뷰 모두 그대로였고 아메리카노도 맛있습니다. #감성샷 #오션뷰', createdAt: '2026-11-20T10:57:00' },
    { id: 'r76', cafeId: 'c33', nick: '달콤한하루', rating: 4, purpose: '감성샷', text: '아메리카노 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 카페라떼도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-20T10:57:00' },
    { id: 'r77', cafeId: 'c33', nick: '조용한오후', rating: 5, purpose: '감성샷', text: '아메리카노도 좋았고 카페라떼도 무난했어요. 안목에서 사진 찍으러 가기 좋았습니다. #오션뷰 #감성샷', createdAt: '2026-11-20T10:57:00' },
    { id: 'r81', cafeId: 'c55', nick: '말차한잔', rating: 5, purpose: '휴식', text: '소양강이 통창으로 보이는 자리에서 말차·딸기 아인슈페너를 마셨어요. 야외 빈백 자리에서 강바람 맞으며 앉아 있기 좋습니다. #오션뷰 #자연뷰', createdAt: '2026-12-04T15:23:00' },
    { id: 'r82', cafeId: 'c55', nick: '기말생', rating: 4, purpose: '휴식', text: '주차장이 넓고 2층 LP 뮤직홀도 멋져요. 뷰 좋은 창가 자리는 일찍 가야 합니다.', createdAt: '2026-12-04T15:23:00' },
    { id: 'r83', cafeId: 'c51', nick: '골목탐험가', rating: 5, purpose: '디저트', text: '꿈돌이 크레이프 케이크가 진짜 귀여워요. 얇은 크레이프 사이에 과일이 가득하고, 성심당 본점에서 걸어서 2분이라 코스로 들르기 좋습니다. #디저트 #꿈돌이', createdAt: '2026-12-05T16:30:00' },
    { id: 'r84', cafeId: 'c51', nick: '사진쟁이', rating: 4, purpose: '디저트', text: '여름말랑소다랑 같이 먹으니 딱이었어요. 대기가 있으면 이용 시간이 정해지니 참고하세요.', createdAt: '2026-12-05T16:30:00' },
    { id: 'r85', cafeId: 'c52', nick: '휴식러', rating: 5, purpose: '디저트', text: '메론파르페에 뉴 젤리소다, 바나나스플릿까지 시켰어요. 과일이 진짜 많이 올라가고 캐릭터 소품이 가득해 사진 찍기 좋습니다. #감성샷 #파르페', createdAt: '2026-12-06T17:37:00' },
    { id: 'r86', cafeId: 'c52', nick: '디저트헌터', rating: 4, purpose: '디저트', text: '은행동 2층이라 중앙로역에서 가깝습니다. 시즌 메뉴가 바뀐다고 하니 다시 가보려고요.', createdAt: '2026-12-06T17:37:00' },
    { id: 'r87', cafeId: 'c53', nick: '동네주민', rating: 5, purpose: '디저트', text: '꿈돌이과일파르페가 양도 많고 과일도 신선해요. 2층 소품숍에서 꿈돌이 굿즈도 구경하고 레몬파이도 포장했어요. #디저트 #은행동', createdAt: '2026-12-07T10:44:00' },
    { id: 'r88', cafeId: 'c53', nick: '카페투어', rating: 4, purpose: '디저트', text: '조용해서 앉아 있기 좋았어요. 수요일은 쉬니까 요일 확인하고 가세요.', createdAt: '2026-12-07T10:44:00' },
    { id: 'r89', cafeId: 'c54', nick: '오후세시', rating: 5, purpose: '디저트', text: '딸기 빙수가 산처럼 올라와요. 시리얼과 아이스크림이 같이 나와서 식감이 좋고, 자정까지 해서 늦게 들르기 편합니다. #디저트 #빙수', createdAt: '2026-12-08T11:51:00' },
    { id: 'r90', cafeId: 'c54', nick: '무드메이커', rating: 4, purpose: '디저트', text: '도안동 골목이라 조용하고 좌석도 넓어요. 수제 디저트 종류가 정말 많습니다.', createdAt: '2026-12-08T11:51:00' },
    { id: 'r91', cafeId: 'c30', nick: '카공러', rating: 5, purpose: '휴식', text: '청주에서 조용히 쉬다 오기 좋았습니다. 드립커피도 깔끔하고 한옥 찻집도 그대로였어요. #휴식 #조용한카공', createdAt: '2026-11-27T17:14:00' },
    { id: 'r92', cafeId: 'c30', nick: '인스타감성', rating: 4, purpose: '휴식', text: '처음엔 한옥 찻집 때문에 갔는데, 쌍화탕가 생각보다 좋았습니다. 다만 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-27T17:14:00' },
    { id: 'r93', cafeId: 'c30', nick: '커피콩', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 한옥 찻집는 여전했고 드립커피 맛도 그대로였습니다. #휴식 #조용한카공', createdAt: '2026-11-27T17:14:00' },
    { id: 'r94', cafeId: 'c32', nick: '달콤한하루', rating: 5, purpose: '휴식', text: '사진 찍기 좋은 자리가 많아요. 한옥 브런치, 계룡산 뷰 모두 그대로였고 쌍화차도 맛있습니다. #휴식 #한옥카페', createdAt: '2026-11-28T18:25:00' },
    { id: 'r95', cafeId: 'c32', nick: '조용한오후', rating: 5, purpose: '휴식', text: '처음엔 한옥 브런치 때문에 갔는데, 버섯 리조또가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-28T18:25:00' },
    { id: 'r96', cafeId: 'c32', nick: '주말나들이', rating: 5, purpose: '휴식', text: '쌍화차도 좋았고 버섯 리조또도 무난했어요. 공주에서 조용히 쉬다 오기 좋았습니다. #한옥카페 #휴식', createdAt: '2026-11-28T18:25:00' },
    { id: 'r100', cafeId: 'c37', nick: '기말생', rating: 4, purpose: '휴식', text: '객리단길 한옥이 좋아서 찾아간 곳인데 기대 이상이었어요. 핸드드립커피에 카페라떼까지 곁들이면 딱입니다. #조용한카공 #휴식', createdAt: '2026-11-21T11:47:00' },
    { id: 'r101', cafeId: 'c37', nick: '골목탐험가', rating: 5, purpose: '휴식', text: '객리단길 골목에 있어 찾기 쉽고, 조용히 쉬다 오기 좋았습니다. 카페라떼도 괜찮았는데 자리 간격이 넓어 조용합니다.', createdAt: '2026-11-21T11:47:00' },
    { id: 'r102', cafeId: 'c37', nick: '사진쟁이', rating: 4, purpose: '휴식', text: '핸드드립커피도 좋았고 카페라떼도 무난했어요. 객리단길에서 조용히 쉬다 오기 좋았습니다. #한옥카페 #휴식', createdAt: '2026-11-21T11:47:00' },
    { id: 'r103', cafeId: 'c38', nick: '휴식러', rating: 5, purpose: '휴식', text: '담양에서 조용히 쉬다 오기 좋았습니다. 죽녹원 죽염라떼도 깔끔하고 죽녹원 앞도 그대로였어요. #휴식 #우드톤', createdAt: '2026-11-22T12:58:00' },
    { id: 'r104', cafeId: 'c38', nick: '디저트헌터', rating: 5, purpose: '휴식', text: '죽녹원 죽염라떼 마시러 다시 들렀어요. 조용히 쉬다 오기 좋았습니다. 수제생돈까스도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-22T12:58:00' },
    { id: 'r105', cafeId: 'c38', nick: '동네주민', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 죽녹원 앞는 여전했고 죽녹원 죽염라떼 맛도 그대로였습니다. #휴식 #우드톤', createdAt: '2026-11-22T12:58:00' },
    { id: 'r106', cafeId: 'c39', nick: '카페투어', rating: 4, purpose: '감성샷', text: '사진 찍기 좋은 자리가 많아요. 여수 바다뷰, 대형 주차장 모두 그대로였고 코코 오션 망고도 맛있습니다. #감성샷 #오션뷰', createdAt: '2026-11-23T13:09:00' },
    { id: 'r107', cafeId: 'c39', nick: '오후세시', rating: 4, purpose: '감성샷', text: '코코 오션 망고 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 아메리카노도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-23T13:09:00' },
    { id: 'r108', cafeId: 'c39', nick: '무드메이커', rating: 5, purpose: '감성샷', text: '코코 오션 망고도 좋았고 아메리카노도 무난했어요. 여수에서 사진 찍으러 가기 좋았습니다. #오션뷰 #감성샷', createdAt: '2026-11-23T13:09:00' },
    { id: 'r109', cafeId: 'c40', nick: '카공러', rating: 5, purpose: '감성샷', text: '연어 에그베네딕트가 좋았어요. 광안대교 뷰가 분위기를 만들어 줘서 광안리에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #오션뷰 #감성샷', createdAt: '2026-11-24T14:20:00' },
    { id: 'r110', cafeId: 'c40', nick: '인스타감성', rating: 4, purpose: '감성샷', text: '처음엔 광안대교 뷰 때문에 갔는데, 프렌치토스트가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-24T14:20:00' },
    { id: 'r111', cafeId: 'c40', nick: '커피콩', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 광안대교 뷰는 여전했고 연어 에그베네딕트 맛도 그대로였습니다. #감성샷 #햇살맛집', createdAt: '2026-11-24T14:20:00' },
    { id: 'r112', cafeId: 'c41', nick: '달콤한하루', rating: 5, purpose: '휴식', text: '일본 감성이 좋아서 찾아간 곳인데 기대 이상이었어요. 고양이 푸딩에 키리모찌 세트까지 곁들이면 딱입니다. #빈티지 #휴식', createdAt: '2026-11-25T15:31:00' },
    { id: 'r113', cafeId: 'c41', nick: '조용한오후', rating: 5, purpose: '휴식', text: '처음엔 일본 감성 때문에 갔는데, 키리모찌 세트가 생각보다 좋았습니다. 다만 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-25T15:31:00' },
    { id: 'r114', cafeId: 'c41', nick: '주말나들이', rating: 5, purpose: '휴식', text: '고양이 푸딩도 좋았고 키리모찌 세트도 무난했어요. 전포에서 조용히 쉬다 오기 좋았습니다. #일본풍 #휴식', createdAt: '2026-11-25T15:31:00' },
    { id: 'r115', cafeId: 'c42', nick: '필름러버', rating: 5, purpose: '디저트', text: '동성로에서 디저트 먹으러 가기 좋았습니다. 랑데자뷰 라떼도 깔끔하고 루프탑도 그대로였어요. #디저트 #빈티지', createdAt: '2026-11-26T16:42:00' },
    { id: 'r116', cafeId: 'c42', nick: '빈티지러버', rating: 4, purpose: '디저트', text: '동성로 골목에 있어 찾기 쉽고, 디저트 먹으러 가기 좋았습니다. 땅콩크림크로플도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-26T16:42:00' },
    { id: 'r117', cafeId: 'c42', nick: '말차한잔', rating: 5, purpose: '디저트', text: '주말에 다시 다녀왔는데 루프탑는 여전했고 랑데자뷰 라떼 맛도 그대로였습니다. #디저트 #빈티지', createdAt: '2026-11-26T16:42:00' },
    { id: 'r118', cafeId: 'c43', nick: '기말생', rating: 4, purpose: '감성샷', text: '사진 찍기 좋은 자리가 많아요. 한옥과 연못, 대나무 정원 모두 그대로였고 말차크림우유도 맛있습니다. #감성샷 #한옥카페', createdAt: '2026-11-27T17:53:00' },
    { id: 'r119', cafeId: 'c43', nick: '골목탐험가', rating: 5, purpose: '감성샷', text: '황리단길 골목에 있어 찾기 쉽고, 사진 찍으러 가기 좋았습니다. 수플레 카스텔라도 괜찮았는데 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-27T17:53:00' },
    { id: 'r120', cafeId: 'c43', nick: '사진쟁이', rating: 4, purpose: '감성샷', text: '말차크림우유도 좋았고 수플레 카스텔라도 무난했어요. 황리단길에서 사진 찍으러 가기 좋았습니다. #한옥카페 #감성샷', createdAt: '2026-11-27T17:53:00' },
    { id: 'r121', cafeId: 'c44', nick: '휴식러', rating: 5, purpose: '휴식', text: '말차빙수가 좋았어요. 일본풍 한옥이 분위기를 만들어 줘서 황리단길에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #일본풍 #휴식', createdAt: '2026-11-28T18:04:00' },
    { id: 'r122', cafeId: 'c44', nick: '디저트헌터', rating: 5, purpose: '휴식', text: '말차빙수 마시러 다시 들렀어요. 조용히 쉬다 오기 좋았습니다. 말차카스테라도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-28T18:04:00' },
    { id: 'r123', cafeId: 'c44', nick: '동네주민', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 일본풍 한옥는 여전했고 말차빙수 맛도 그대로였습니다. #휴식 #한옥카페', createdAt: '2026-11-28T18:04:00' },
    { id: 'r124', cafeId: 'c45', nick: '카페투어', rating: 4, purpose: '감성샷', text: '애월 바다가 좋아서 찾아간 곳인데 기대 이상이었어요. 아메리카노에 제주감귤밀크티까지 곁들이면 딱입니다. #햇살맛집 #감성샷', createdAt: '2026-11-20T10:15:00' },
    { id: 'r125', cafeId: 'c45', nick: '오후세시', rating: 4, purpose: '감성샷', text: '아메리카노 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 제주감귤밀크티도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-20T10:15:00' },
    { id: 'r126', cafeId: 'c45', nick: '무드메이커', rating: 5, purpose: '감성샷', text: '아메리카노도 좋았고 제주감귤밀크티도 무난했어요. 애월에서 사진 찍으러 가기 좋았습니다. #오션뷰 #감성샷', createdAt: '2026-11-20T10:15:00' },
    { id: 'r127', cafeId: 'c46', nick: '카공러', rating: 5, purpose: '휴식', text: '성산에서 조용히 쉬다 오기 좋았습니다. 아메리카노도 깔끔하고 성산일출봉 뷰도 그대로였어요. #휴식 #모던', createdAt: '2026-11-21T11:26:00' },
    { id: 'r128', cafeId: 'c46', nick: '인스타감성', rating: 4, purpose: '휴식', text: '처음엔 성산일출봉 뷰 때문에 갔는데, 크루아상가 생각보다 좋았습니다. 다만 주말 오후에는 사람이 많아요.', createdAt: '2026-11-21T11:26:00' },
    { id: 'r129', cafeId: 'c46', nick: '커피콩', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 성산일출봉 뷰는 여전했고 아메리카노 맛도 그대로였습니다. #휴식 #모던', createdAt: '2026-11-21T11:26:00' },
    { id: 'r130', cafeId: 'c56', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '조용한 휴식', text: '행궁동 테르소. 고양이 두 마리가 나란히 앉아 있을 때가 제일 예뻤어요. 수플레 나오는 20분 동안 구경했습니다.', createdAt: '2026-12-10T15:40:00', photo: 'assets/visit-11.jpg'},
    { id: 'r131', cafeId: 'c56', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '조용한 휴식', text: '창가에 앉은 고양이가 손 내밀면 코인사를 해 줘요. 커피 식기 전에 사진부터 찍었습니다.', createdAt: '2026-12-10T15:52:00', photo: ''},
    { id: 'r132', cafeId: 'c56', nick: '새이', userId: 'seed-saeyi', rating: 4, purpose: '감성 사진', text: '입구 화분 선반. 골목 안쪽이라 지나가다 놓치기 쉬운데, 문 앞부터 예뻐요.', createdAt: '2026-12-10T16:05:00'},
    { id: 'r133', cafeId: 'c57', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '디저트', text: '썸머나츠 트레이. 케이크도 컵도 전부 키티라서 먹기 전에 사진만 열 장 찍었어요.', createdAt: '2026-12-11T11:20:00', photo: 'assets/visit-14.jpg'},
    { id: 'r134', cafeId: 'c49', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '조용한 휴식', text: '3단 트레이 애프터눈티. 찻잔까지 꽃무늬라서 테이블만 계속 찍게 됩니다.', createdAt: '2026-12-10T13:10:00'},
    { id: 'r135', cafeId: 'c49', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '감성 사진', text: '벽면 가득한 티 캐디. 마리아쥬 프레르 틴이 차곡차곡 꽂혀 있어요.', createdAt: '2026-12-10T13:24:00'},
    { id: 'r136', cafeId: 'c49', nick: '새이', userId: 'seed-saeyi', rating: 4, purpose: '감성 사진', text: '금색 거울과 시계가 늘어선 벽. 이 자리에 앉으면 사진이 잘 나옵니다.', createdAt: '2026-12-10T13:38:00'},
    { id: 'r137', cafeId: 'c49', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '조용한 휴식', text: '찻잔과 소품이 가득한 선반. 구석구석 볼 게 많아서 한 바퀴 돌았어요.', createdAt: '2026-12-10T13:52:00'},
    { id: 'r138', cafeId: 'c55', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '감성 사진', text: '어스17 잔디 마당. 소양강 쪽으로 의자가 놓여 있어요.', createdAt: '2026-12-09T16:20:00'},
    { id: 'r139', cafeId: 'c55', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '조용한 휴식', text: '해 질 무렵 마당. 이 시간에 가면 하늘이 제일 예쁩니다.', createdAt: '2026-12-09T17:05:00'},
    { id: 'r140', cafeId: 'c55', nick: '새이', userId: 'seed-saeyi', rating: 4, purpose: '감성 사진', text: '돌담길 따라 올라오는 길. 입구부터 뷰가 시작돼요.', createdAt: '2026-12-09T17:18:00'},
    { id: 'r141', cafeId: 'c52', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '감성 사진', text: '샤르망 입구 리락쿠마. 문 열자마자 사진부터 찍었습니다.', createdAt: '2026-12-09T19:10:00'},
    { id: 'r142', cafeId: 'c52', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '감성 사진', text: '곰인형 가득한 방. 테이블마다 캐릭터 소품이 놓여 있어요.', createdAt: '2026-12-09T19:22:00'},
    { id: 'r143', cafeId: 'c52', nick: '새이', userId: 'seed-saeyi', rating: 4, purpose: '디저트', text: '캐릭터 스티커 벽. 여기서 셀카 찍는 사람이 많더라고요.', createdAt: '2026-12-09T19:35:00'},
    { id: 'r144', cafeId: 'c53', nick: '새이', userId: 'seed-saeyi', rating: 4, purpose: '감성 사진', text: '로크하우스 소품숍 코너. 화분과 인형이 같이 진열돼 있어요.', createdAt: '2026-12-08T18:40:00'},
    { id: 'r145', cafeId: 'c53', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '감성 사진', text: '별 가랜드 걸린 창가 자리. 조명 켜지면 더 예뻐집니다.', createdAt: '2026-12-08T18:55:00'},
    { id: 'r146', cafeId: 'c58', nick: '새이', userId: 'seed-saeyi', rating: 5, purpose: '디저트', text: '갈마동 멜로. 멜로 파르페와 딸기라떼. 파르페가 진짜 큽니다.', createdAt: '2026-12-11T14:05:00', photo: 'assets/visit-27.jpg'},
  ];

  /* --- 사진 리뷰 · 예시 리뷰 일부에 카페 사진과 메뉴 사진을 붙입니다 (과제용 가상 데이터) ---
     첫 리뷰에는 카페 사진(카드·상세와 같은 매장 사진), 두 번째 리뷰에는 대표 메뉴 사진을 붙여
     리뷰 목록에서 사진이 붙은 후기와 글만 있는 후기가 섞여 보이게 했습니다.
     직접 방문한 카페의 추가 사진은 리뷰가 아니라 상세 상단 소개 사진 갤러리(cafe.photos)에 넣습니다. */
  (function attachReviewPhotos() {
    var seen = {};
    SEED_REVIEWS.forEach(function (r) {
      var cafe = findCafe(r.cafeId);
      if (!cafe) return;
      var n = seen[r.cafeId] || 0;
      seen[r.cafeId] = n + 1;
      // 이미 사진을 지정한 리뷰(사진 없이 두려고 빈 값으로 둔 리뷰 포함)는 건드리지 않습니다.
      if (r.photo !== undefined) return;
      if (n === 0) {
        r.photo = cafe.img;
      } else if (n === 1) {
        var second = (cafe.menu || [])[1];
        if (second && MENU_PHOTOS[second.photo]) r.photo = MENU_PHOTOS[second.photo];
      }
    });
  })();

  /* --- 예시 커뮤니티 글 (가상) --- */
  var SEED_POSTS = [
    {
      id: 'p1', cat: '감성샷 투어', nick: '필름러버', likes: 42, createdAt: '2026-12-06T14:20:00',
      title: '성수 감성샷 코스, 이 순서로 돌면 하루가 알찹니다',
      body: '오전 10시 센터커피 서울숲점 → 점심 먹고 어니언 성수 → 해질 때 대림창고 코스로 다녔어요.\n\n서울숲점은 창가로 햇살이 길게 들어오고, 어니언은 팡도르가 갓 나오는 시간에 맞춰 가는 게 좋아요. 대림창고는 층고가 높아서 마지막 한 장이 잘 나옵니다. #성수 #감성샷 #인스타감성'
    },
    {
      id: 'p2', cat: '카공 명당', nick: '과제지옥', likes: 31, createdAt: '2026-12-05T21:10:00',
      title: '콘센트·조용함 직접 검증한 연남·합정 카공 명당 3곳',
      body: '1. 센트럴사이트 연남점 — 2층 테이블 간격 넓고 콘센트 자리 많음\n2. 카페공명 망원책빵 — 책장 사이 자리가 조용하고 소금빵도 맛있음\n3. 어반플랜트 합정 — 마당 자리에서 노트북 펴기 좋음\n\n기말 기간에 다 써먹었습니다… #조용한카공 #카공명당'
    },
    {
      id: 'p3', cat: '디저트·원두', nick: '달콤한하루', likes: 27, createdAt: '2026-12-04T16:45:00',
      title: '성수 팡도르 vs 강남 케이크 vs 청담 에끌레어, 셋 비교 후기',
      body: '제 입맛 기준으로는 어니언 성수 팡도르 > 까치화방 딸기 생크림 케이크 > 기욤 에끌레어 순이었어요. 팡도르는 갓 나왔을 때 먹어야 진하고, 까치화방은 케이크에 꽃까지 같이 와서 선물용으로 좋습니다. #디저트 #팡도르'
    },
    {
      id: 'p4', cat: '자유', nick: '무드메이커', likes: 18, createdAt: '2026-12-03T23:05:00',
      title: '카공할 때 듣는 플리 추천해 주세요',
      body: '가사 없는 재즈나 로파이가 좋더라고요. 조용한 카페에서 듣기 좋은 플리 있으면 알려 주세요!'
    },
    {
      id: 'p5', cat: '카공 명당', nick: '밤샘러', likes: 12, createdAt: '2026-12-02T19:30:00',
      title: '자정까지 여는 카페 아시는 분?',
      body: '대전 도안동 카페 데오가 자정까지 해서 다행이었어요. 은행동 로크하우스도 저녁 늦게까지 해서 작업하기 좋습니다. 다른 동네에도 늦게까지 하는 곳 있으면 공유 부탁드려요.'
    },
    {
      id: 'p6', cat: '감성샷 투어', nick: '삼청동주민', likes: 22, createdAt: '2026-12-01T13:15:00',
      title: '보정 없이도 예쁜 한옥 카페 (서촌·북촌)',
      body: '나무사이로 내자 마당에서 찍은 사진인데 필터를 안 썼어요. 오전 햇살이 들어올 때가 제일 예쁘고, 정이 있는 차는 창밖으로 경복궁이 보입니다. #한옥카페 #햇살맛집'
    },
    {
      id: 'p7', cat: '카공 명당', nick: '송도직장인', likes: 16, createdAt: '2026-12-07T09:20:00',
      title: '송도에서 조용히 노트북 펼 곳 두 곳',
      body: '스탠다드 스퀘어는 통창이라 밝고 콘센트도 넉넉해요. 더 조용히 집중하고 싶으면 카페꼼마 송도점 2층이 낫습니다. 1인석이 많고 스탠드 조명도 있어요.\n\n평일 저녁엔 카페꼼마, 주말 낮엔 스탠다드 스퀘어 조합으로 다니고 있습니다.'
    },
    {
      id: 'p8', cat: '디저트·원두', nick: '청주나들이', likes: 19, createdAt: '2026-12-08T16:05:00',
      title: '성안길에서 커피 한 잔 하기 좋은 시간',
      body: '성안길 골목 고은당에서 커피 한 잔 했어요. 골목이 조용해서 좋았고, 오후 세 시쯤 창가 자리에 앉으면 햇살이 길게 들어옵니다. #청주 #감성샷'
    },
    {
      id: 'p9', cat: '감성샷 투어', nick: '부산필름', likes: 24, createdAt: '2026-12-09T15:40:00',
      title: '전포 다다미 찻집, 필름 카메라 들고 다녀왔어요',
      body: '전포 카페거리 골목 2층, 문을 열면 다다미방이 나오는 곳이에요. 낮은 탁자에 앉아 호지차 마시는데 노란 스탠드 불빛이 필름 감성 그대로였습니다.\n\n사진은 조용히, 플래시는 꺼 주세요. 오후 네 시쯤 창으로 드는 빛이 제일 좋았어요. #다다미 #일본풍 #필름감성'
    },
    {
      id: 'p10', cat: '카공 명당', nick: '제주한달살이', likes: 15, createdAt: '2026-12-09T09:30:00',
      title: '성산 들뷰에서 일주일 카공한 후기',
      body: '프릳츠 제주성산점은 들판과 오름이 창을 채우는 단층 카페예요. 좌석 간격이 넓고 음악이 작아서 오전 내내 노트북 펴기 좋았습니다.\n\n아침 아홉 시에 열어서 그때 가면 거의 혼자입니다. 점심 지나면 여행객이 늘어나요. #조용한카공 #우드톤'
    }
  ];

  /* --- 예시 댓글 (가상) --- */
  var SEED_COMMENTS = [
    { id: 'sc1', postId: 'p1', nick: '핑크덕후', text: '사진 진짜 예뻐요! 코스 저장했어요 🙌' },
    { id: 'sc2', postId: 'p1', nick: '주말나들이', text: '저도 이 코스 따라가 볼래요. 대림창고는 몇 시에 가셨어요?' },
    { id: 'sc3', postId: 'p2', nick: '기말생', text: '연남 2층 진짜 조용해요. 인정합니다.' },
    { id: 'sc4', postId: 'p3', nick: '딸기성애자', text: '까치화방 케이크는 선물용으로도 좋죠 🍓' },
    { id: 'sc5', postId: 'p4', nick: '조용한사람', text: '빗소리 + 재즈 조합 추천해요.' },
    { id: 'sc6', postId: 'p4', nick: '커피콩', text: '로파이는 무조건 가사 없는 버전으로!' },
    { id: 'sc7', postId: 'p6', nick: '한옥러버', text: '오전 햇살 인정… 저도 또 가고 싶네요.' },
    { id: 'sc8', postId: 'p7', nick: '기말생', text: '카페꼼마 저장했습니다. 이번 주에 가볼게요.' },
    { id: 'sc9', postId: 'p7', nick: '송도러', text: '스탠다드 스퀘어는 평일 오전이 제일 한적해요.' },
    { id: 'sc10', postId: 'p8', nick: '달콤한하루', text: '성안길은 세 시가 포인트군요.' },
    { id: 'sc11', postId: 'p9', nick: '말차러버', text: '여기 다다미방 진짜 좋아요. 호지차 라떼 추천합니다.' },
    { id: 'sc12', postId: 'p10', nick: '기말생', text: '제주 가면 꼭 가보려고요. 저장했습니다.' }
  ];

  /* --- 오픈 채팅방 (가상 예시) --- */
  var CHAT_ROOMS = [
    { id: 'room-share', name: '카페 공유방', desc: '오늘 다녀온 카페 사진과 후기를 나눠요' },
    { id: 'room-together', name: '같이 카페 가실 분', desc: '동행 모집 · 주말 카페 메이트 구하기' },
    { id: 'room-study', name: '카공·디저트 수다방', desc: '카공 자리 팁과 디저트 신메뉴 이야기' }
  ];

  var SEED_CHAT = {
    'room-share': [
      { id: 'ch1', nick: '필름러버', text: '어제 성수 센터커피에서 찍은 사진인데, 창가 자리 햇살이 진짜 좋았어요.', createdAt: '2026-12-10T10:12:00' },
      { id: 'ch2', nick: '삼청동주민', text: '서촌 나무사이로는 오전 햇살이 최고예요. 11시 전에 가면 마당 자리 잡기 쉬워요.', createdAt: '2026-12-10T11:03:00' },
      { id: 'ch3', nick: '송도러', text: '송도 스탠다드 스퀘어도 창가가 넓어서 사진 잘 나옵니다. 주말엔 사람이 많아요.', createdAt: '2026-12-10T13:40:00' },
      { id: 'ch4', nick: '달콤한하루', text: '요즘은 대전 미뉴브 꿈돌이 케이크가 제일 귀엽더라고요.', createdAt: '2026-12-10T15:22:00' },
      { id: 'ch5', nick: '커피콩', text: '오늘 공주 온더기와 다녀왔어요. 돌담 정원이 사진 맛집이네요.', createdAt: '2026-12-10T18:05:00' }
    ],
    'room-together': [
      { id: 'ch6', nick: '주말나들이', text: '이번 주 토요일 오후에 양평 테라로사 같이 가실 분 있나요? 차 있습니다.', createdAt: '2026-12-10T09:20:00' },
      { id: 'ch7', nick: '무드메이커', text: '저요! 저도 양평 쪽 가보고 싶었어요.', createdAt: '2026-12-10T10:05:00' },
      { id: 'ch8', nick: '기말생', text: '평일 저녁에 판교 쪽에서 같이 카공하실 분? 8시까지 조용한 곳 찾고 있어요.', createdAt: '2026-12-10T12:30:00' },
      { id: 'ch9', nick: '밤샘러', text: '이번 주 금요일 저녁에 대전 은행동 로크하우스 가실 분 계신가요?', createdAt: '2026-12-10T14:10:00' },
      { id: 'ch10', nick: '핑크덕후', text: '주말 오전에 성수 도는 코스 같이 하실 분 댓글 주세요.', createdAt: '2026-12-10T17:45:00' }
    ],
    'room-study': [
      { id: 'ch11', nick: '과제지옥', text: '카페꼼마 송도점 2층은 대화 소리가 거의 없어서 책 읽기 좋아요.', createdAt: '2026-12-10T08:50:00' },
      { id: 'ch12', nick: '조용한사람', text: '카페공명 망원책빵은 책장 사이 자리가 조용해서 오전 카공용으로 좋아요.', createdAt: '2026-12-10T10:40:00' },
      { id: 'ch13', nick: '기말생', text: '스탠다드 스퀘어는 테이블마다 콘센트가 있어서 노트북 펴기 편해요.', createdAt: '2026-12-10T13:15:00' },
      { id: 'ch14', nick: '커피콩', text: '대전 카페 데오는 자정까지 해서 야간 작업하기 좋습니다.', createdAt: '2026-12-10T16:20:00' },
      { id: 'ch15', nick: '달콤한하루', text: '카공하다 디저트 땡기면 미뉴브 꿈돌이 케이크 추천해요.', createdAt: '2026-12-10T19:30:00' }
    ]
  };

  /* ==========================================================
     2. 저장소(localStorage) 유틸
     - 리뷰/글/찜은 "항목 하나당 키 하나"로 저장합니다.
       (예: cafemoa:review:r_ab12cd, cafemoa:fav:demo:c3)
     ========================================================== */

  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(PREFIX + key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
        return true;
      } catch (err) {
        toast('저장 공간이 부족해 저장하지 못했습니다');
        return false;
      }
    },
    remove: function (key) {
      try { localStorage.removeItem(PREFIX + key); } catch (err) { /* 무시 */ }
    },
    // prefix 로 시작하는 키 목록 (앞의 cafemoa: 를 뗀 형태)
    keys: function (prefix) {
      var out = [];
      try {
        for (var i = 0; i < localStorage.length; i += 1) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX + prefix) === 0) out.push(k.slice(PREFIX.length));
        }
      } catch (err) { /* 무시 */ }
      return out;
    }
  };

  /* ==========================================================
     3. 전역 상태
     ========================================================== */

  /* ----------------------------------------------------------
     가격대 범위 — 카페 대표 가격의 실제 최소~최대를 500원 단위로 넓혀
     카페 찾기의 두 손잡이 바(최소~최대) 범위로 씁니다.
     ---------------------------------------------------------- */
  var PRICE_STEP = 500;
  var PRICE_RANGE = (function () {
    var lo = Infinity, hi = -Infinity;
    CAFES.forEach(function (c) {
      var p = Number(c.price);
      if (!isFinite(p)) return;
      if (p < lo) lo = p;
      if (p > hi) hi = p;
    });
    if (!isFinite(lo) || !isFinite(hi)) { lo = 0; hi = 10000; }
    var min = Math.floor(lo / PRICE_STEP) * PRICE_STEP;
    var max = Math.ceil(hi / PRICE_STEP) * PRICE_STEP;
    if (max <= min) max = min + PRICE_STEP;
    return { min: min, max: max, step: PRICE_STEP };
  })();

  function snapPrice(value) {
    var n = Number(value);
    if (!isFinite(n)) return PRICE_RANGE.min;
    return Math.min(PRICE_RANGE.max, Math.max(PRICE_RANGE.min, Math.round(n / PRICE_STEP) * PRICE_STEP));
  }

  // 빠른 선택 — 기존 가격대 칩을 그대로 범위로 옮긴 것 (전체 / 4천 원 이하 / 5~6천 원대 / 7천 원 이상)
  var PRICE_PRESETS = [
    { key: 'all', label: '전체', min: PRICE_RANGE.min, max: PRICE_RANGE.max },
    { key: 'low', label: '4천 원 이하', min: PRICE_RANGE.min, max: 4000 },
    { key: 'mid', label: '5~6천 원대', min: 4500, max: 6500 },
    { key: 'high', label: '7천 원 이상', min: 7000, max: PRICE_RANGE.max }
  ].map(function (p) {
    var lo = snapPrice(p.min), hi = snapPrice(p.max);
    if (hi < lo) hi = lo;
    return { key: p.key, label: p.label, min: lo, max: hi };
  });

  var state = {
    view: 'home',
    // 카페 찾기(조건 검색) 상태 — 지역은 권역(area) → 세부 지역(district) 2단계
    query: '',
    area: '',
    district: '',
    priceMin: PRICE_RANGE.min,
    priceMax: PRICE_RANGE.max,
    moods: [],
    menuCat: '',
    tags: [],
    sort: 'recommend',
    // 목록 보기 / 지도 보기 · 지도에서 찜한 카페만 보기 · 지도에서 고른 카페
    findMode: 'list',
    mapFav: false,
    mapCafeId: '',
    // 사진으로 카페 찾기 — 올린 사진과 비슷한 카페 결과
    photoSearch: { active: false, url: '', label: '', sample: false, matches: [] },
    // 커뮤니티
    cTab: 'board',
    communityCat: 'all',
    communitySort: 'new',
    boardFilter: 'all',
    openComments: [],
    openFeedComments: [],
    chatRoom: 'room-share',
    dmPeer: '',
    // 홈(취향 추천) 상태
    rankingMode: 'live',
    rec: { purpose: '', mood: '', companion: '' },
    // 마이페이지 · 내 피드
    myTab: 'feed',
    feedDraft: { images: [], cafe: '', region: '', caption: '', error: '' },
    feedOpen: '',
    // 프로필(개인정보) 수정 모달 초안
    profileDraft: { photo: '', id: '', nick: '' },
    // 로그인 · 모달
    session: null,
    pendingAuth: null,
    modal: { type: '', cafeId: '', lastFocus: null },
    reviewDraft: { rating: 0, purpose: '', error: '', text: '', photo: '' },
    pendingReviewDelete: null
  };

  /* ==========================================================
     4. 공통 헬퍼
     ========================================================== */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // HTML 에 넣는 모든 사용자 입력은 이 함수를 거칩니다 (XSS 방지)
  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function won(price) { return Number(price).toLocaleString('ko-KR') + '원'; }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function findCafe(id) {
    for (var i = 0; i < CAFES.length; i += 1) {
      if (CAFES[i].id === id) return CAFES[i];
    }
    return null;
  }

  function purposeOf(key) {
    for (var i = 0; i < PURPOSES.length; i += 1) if (PURPOSES[i].key === key) return PURPOSES[i];
    return null;
  }

  function moodOf(key) {
    for (var i = 0; i < MOODS.length; i += 1) if (MOODS[i].key === key) return MOODS[i];
    return null;
  }

  function companionOf(key) {
    for (var i = 0; i < COMPANIONS.length; i += 1) if (COMPANIONS[i].key === key) return COMPANIONS[i];
    return null;
  }

  // ---- 지역(2단계) 헬퍼 ----
  function areaEntry(key) {
    if (!key || key === '전체') return null;
    for (var i = 0; i < AREAS.length; i += 1) if (AREAS[i].key === key) return AREAS[i];
    return null;
  }

  function districtsOf(areaKey) {
    var area = areaEntry(areaKey);
    return area ? area.districts : [];
  }

  function districtEntry(areaKey, districtKey) {
    var list = districtsOf(areaKey);
    for (var i = 0; i < list.length; i += 1) if (list[i].key === districtKey) return list[i];
    return null;
  }

  // 카드·상세에서 쓰는 지역 표기 (예: “서울 마포구”)
  function placeOf(cafe) {
    return cafe.area + ' ' + cafe.district;
  }

  function countInArea(areaKey) {
    return CAFES.filter(function (c) { return c.area === areaKey; }).length;
  }

  function countInDistrict(areaKey, districtKey) {
    return CAFES.filter(function (c) { return c.area === areaKey && c.district === districtKey; }).length;
  }

  function priceBandOf(price) {
    for (var i = 0; i < PRICE_BANDS.length; i += 1) {
      if (PRICE_BANDS[i].test(price)) return PRICE_BANDS[i];
    }
    return PRICE_BANDS[1];
  }

  /* ----------------------------------------------------------
     가격대 범위 — 상태 · 계산 · 렌더링
     ---------------------------------------------------------- */

  function priceInRange(price, lo, hi) {
    return Number(price) >= lo && Number(price) <= hi;
  }

  function priceRangeIsFull() {
    return state.priceMin <= PRICE_RANGE.min && state.priceMax >= PRICE_RANGE.max;
  }

  function countInPriceRange(lo, hi) {
    return CAFES.filter(function (c) { return priceInRange(c.price, lo, hi); }).length;
  }

  // 빠른 선택이 지정한 범위를 상태에 넣습니다 (두 손잡이는 최소 500원 간격 유지)
  function setPriceRange(lo, hi) {
    state.priceMin = snapPrice(lo);
    state.priceMax = snapPrice(hi);
    if (state.priceMax - state.priceMin < PRICE_STEP) {
      state.priceMax = Math.min(PRICE_RANGE.max, state.priceMin + PRICE_STEP);
      state.priceMin = Math.max(PRICE_RANGE.min, state.priceMax - PRICE_STEP);
    }
  }

  function renderPricePresets() {
    var box = $('#priceChips');
    if (!box) return;
    box.innerHTML = PRICE_PRESETS.map(function (p) {
      var on = p.key === 'all'
        ? priceRangeIsFull()
        : (state.priceMin === p.min && state.priceMax === p.max);
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-price="' + esc(p.key) + '" aria-pressed="' + on + '">' +
        esc(p.label) + '<span class="chip__count">' + countInPriceRange(p.min, p.max) + '</span></button>';
    }).join('');
  }

  function renderPriceRange() {
    var bar = $('#priceBar');
    if (!bar) return;

    var span = PRICE_RANGE.max - PRICE_RANGE.min;
    var pmin = span > 0 ? (state.priceMin - PRICE_RANGE.min) / span : 0;
    var pmax = span > 0 ? (state.priceMax - PRICE_RANGE.min) / span : 1;
    bar.style.setProperty('--pmin', pmin.toFixed(5));
    bar.style.setProperty('--pmax', pmax.toFixed(5));

    var minText = won(state.priceMin);
    var maxText = won(state.priceMax);
    var minLabel = $('#priceMinText'); if (minLabel) minLabel.textContent = minText;
    var maxLabel = $('#priceMaxText'); if (maxLabel) maxLabel.textContent = maxText;
    var minBubble = $('#priceBubbleMin'); if (minBubble) minBubble.textContent = minText;
    var maxBubble = $('#priceBubbleMax'); if (maxBubble) maxBubble.textContent = maxText;

    var countLabel = $('#priceRangeCount');
    if (countLabel) countLabel.textContent = '카페 ' + countInPriceRange(state.priceMin, state.priceMax) + '곳';

    // 직접 입력 칸은 입력 중인 칸을 건드리지 않습니다
    var minInput = $('#priceMinInput');
    if (minInput && document.activeElement !== minInput) minInput.value = state.priceMin.toLocaleString('ko-KR');
    var maxInput = $('#priceMaxInput');
    if (maxInput && document.activeElement !== maxInput) maxInput.value = state.priceMax.toLocaleString('ko-KR');

    var scaleMin = $('#priceScaleMin'); if (scaleMin) scaleMin.textContent = won(PRICE_RANGE.min);
    var scaleMax = $('#priceScaleMax'); if (scaleMax) scaleMax.textContent = won(PRICE_RANGE.max);

    var thumbMin = $('#priceThumbMin');
    if (thumbMin) {
      thumbMin.setAttribute('aria-valuemin', PRICE_RANGE.min);
      thumbMin.setAttribute('aria-valuemax', PRICE_RANGE.max);
      thumbMin.setAttribute('aria-valuenow', state.priceMin);
      thumbMin.setAttribute('aria-valuetext', minText + ' 이상');
    }
    var thumbMax = $('#priceThumbMax');
    if (thumbMax) {
      thumbMax.setAttribute('aria-valuemin', PRICE_RANGE.min);
      thumbMax.setAttribute('aria-valuemax', PRICE_RANGE.max);
      thumbMax.setAttribute('aria-valuenow', state.priceMax);
      thumbMax.setAttribute('aria-valuetext', maxText + ' 이하');
    }
  }

  // 두 손잡이 바 조작 — 드래그 · 트랙 클릭 · 키보드 · 직접 입력
  function bindPriceRange() {
    var bar = $('#priceBar');
    var thumbMin = $('#priceThumbMin');
    var thumbMax = $('#priceThumbMax');
    if (!bar || !thumbMin || !thumbMax) return;

    // CSS 의 --thumb(28px) 과 맞춘 손잡이 반지름 — 바 끝에서 손잡이가 잘리지 않게
    function thumbHalf() {
      return parseFloat(getComputedStyle(bar).getPropertyValue('--thumb')) / 2 || 14;
    }
    function ratioOf(value) {
      var span = PRICE_RANGE.max - PRICE_RANGE.min;
      return span > 0 ? (value - PRICE_RANGE.min) / span : 0;
    }
    function valueAt(clientX) {
      var rect = bar.getBoundingClientRect();
      var half = thumbHalf();
      var usable = Math.max(1, rect.width - half * 2);
      return PRICE_RANGE.min + ((clientX - rect.left - half) / usable) * (PRICE_RANGE.max - PRICE_RANGE.min);
    }
    function centerPx(which) {
      var rect = bar.getBoundingClientRect();
      var half = thumbHalf();
      var usable = Math.max(1, rect.width - half * 2);
      return rect.left + half + usable * ratioOf(which === 'min' ? state.priceMin : state.priceMax);
    }

    var drag = '';
    var grabOffset = 0;
    var gridFrame = 0;

    // 끌고 있는 동안에는 프레임마다 한 번만 목록을 다시 그립니다
    function scheduleGrid() {
      if (gridFrame) return;
      gridFrame = window.requestAnimationFrame(function () { gridFrame = 0; renderGrid(); });
    }

    function apply(which, value) {
      var next = snapPrice(value);
      if (which === 'min') {
        var hi = state.priceMax - PRICE_STEP;
        state.priceMin = Math.min(next, hi);
      } else {
        var lo = state.priceMin + PRICE_STEP;
        state.priceMax = Math.max(next, lo);
      }
      renderPriceRange();
      renderPricePresets();
      scheduleGrid();
    }

    function startDrag(which, e) {
      drag = which;
      (which === 'min' ? thumbMin : thumbMax).classList.add('is-dragging');
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* 구형 브라우저 */ }
    }
    function endDrag(e) {
      if (!drag) return;
      (drag === 'min' ? thumbMin : thumbMax).classList.remove('is-dragging');
      drag = '';
      try { bar.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    }

    bar.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var hitThumb = e.target && e.target.closest ? e.target.closest('.pricerange__thumb') : null;
      var which;
      if (hitThumb) {
        which = hitThumb === thumbMin ? 'min' : 'max';
        grabOffset = e.clientX - centerPx(which);
      } else {
        which = Math.abs(e.clientX - centerPx('min')) <= Math.abs(e.clientX - centerPx('max')) ? 'min' : 'max';
        grabOffset = 0;
        apply(which, valueAt(e.clientX));
      }
      startDrag(which, e);
      if (hitThumb && hitThumb.focus) hitThumb.focus({ preventScroll: true });
      e.preventDefault();
    });

    bar.addEventListener('pointermove', function (e) {
      if (!drag) return;
      apply(drag, valueAt(e.clientX - grabOffset));
    });
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);

    // 키보드 — ←/→ 500원, PageUp/PageDown 2,500원, Home/End 양 끝
    function bindKeys(el, which) {
      el.addEventListener('keydown', function (e) {
        var cur = which === 'min' ? state.priceMin : state.priceMax;
        var next;
        switch (e.key) {
          case 'ArrowLeft': case 'ArrowDown': next = cur - PRICE_STEP; break;
          case 'ArrowRight': case 'ArrowUp': next = cur + PRICE_STEP; break;
          case 'PageDown': next = cur - PRICE_STEP * 5; break;
          case 'PageUp': next = cur + PRICE_STEP * 5; break;
          case 'Home': next = PRICE_RANGE.min; break;
          case 'End': next = PRICE_RANGE.max; break;
          default: return;
        }
        e.preventDefault();
        apply(which, next);
        el.focus({ preventScroll: true });
      });
    }
    bindKeys(thumbMin, 'min');
    bindKeys(thumbMax, 'max');

    // 직접 입력 — 입력이 멈추면 0.45초 뒤 반영, 포커스를 떠나거나 Enter 를 누르면 바로 반영
    function commitInput(which) {
      var input = $(which === 'min' ? '#priceMinInput' : '#priceMaxInput');
      if (!input) return;
      var digits = String(input.value).replace(/[^0-9]/g, '');
      var fallback = which === 'min' ? state.priceMin : state.priceMax;
      apply(which, digits === '' ? fallback : parseInt(digits, 10));
      input.value = (which === 'min' ? state.priceMin : state.priceMax).toLocaleString('ko-KR');
    }

    var timers = { min: 0, max: 0 };
    ['min', 'max'].forEach(function (which) {
      var input = $(which === 'min' ? '#priceMinInput' : '#priceMaxInput');
      if (!input) return;
      input.addEventListener('input', function () {
        clearTimeout(timers[which]);
        timers[which] = setTimeout(function () { commitInput(which); }, 450);
      });
      input.addEventListener('change', function () {
        clearTimeout(timers[which]);
        commitInput(which);
      });
      input.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        clearTimeout(timers[which]);
        commitInput(which);
        input.blur();
      });
    });
  }

  function toggleInList(list, value) {
    var idx = list.indexOf(value);
    if (idx === -1) list.push(value);
    else list.splice(idx, 1);
  }

  // 별점 표시 — 4.7 처럼 소수점도 자연스럽게 보이도록 폭을 비율로 잘라 그립니다
  function starsHTML(rating) {
    var percent = Math.max(0, Math.min(100, (rating / 5) * 100));
    return '<span class="stars" aria-hidden="true">' +
      '<span class="stars__bg">★★★★★</span>' +
      '<span class="stars__fg" style="width:' + percent.toFixed(1) + '%">★★★★★</span>' +
      '</span>';
  }

  function ratingHTML(avg) {
    return '<span class="rating"><span class="rating__star" aria-hidden="true">★</span>' +
      '<span class="rating__num">' + (avg ? avg.toFixed(1) : '–') + '</span></span>';
  }

  function heartIcon() {
    return '<svg class="ico ico--heart" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 20.4 4.6 13a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8A4.7 4.7 0 1 1 19.4 13Z"/></svg>';
  }

  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '.' + mm + '.' + dd;
  }

  function formatRelative(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var diff = Date.now() - d.getTime();
    var min = Math.floor(diff / 60000);
    if (min < 1) return '방금 전';
    if (min < 60) return min + '분 전';
    var hour = Math.floor(min / 60);
    if (hour < 24) return hour + '시간 전';
    var day = Math.floor(hour / 24);
    if (day < 7) return day + '일 전';
    return formatDate(iso);
  }

  function sortByDesc(list, getter) {
    return list.slice().sort(function (a, b) { return getter(b) - getter(a); });
  }

  // 긴 글을 단어 경계에서 자르고 말줄임표를 붙입니다
  function shorten(text, max) {
    var str = String(text || '');
    if (str.length <= max) return str;
    var cut = str.slice(0, max);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > max * 0.55) cut = cut.slice(0, lastSpace);
    return cut.replace(/[\s,·]+$/, '') + '…';
  }

  function moodLabels(cafe) {
    return (cafe.moods || []).map(function (k) {
      var o = moodOf(k);
      return o ? o.label : '';
    }).filter(Boolean).join(' · ');
  }

  function totalMenu(cafe) {
    return cafe.menu && cafe.menu.length ? cafe.menu : [{ name: cafe.sig, price: cafe.price }];
  }

  /* ==========================================================
     5. 리뷰 · 즐겨찾기 계산
     ========================================================== */

  // 이 브라우저에 저장된 리뷰 (직접 쓴 리뷰)
  function myStoredReviews() {
    var out = [];
    var keys = store.keys('review:');
    for (var i = 0; i < keys.length; i += 1) {
      var r = store.get(keys[i]);
      if (r && r.cafeId && typeof r.rating === 'number') out.push(r);
    }
    return out;
  }

  function reviewsOf(cafeId) {
    var list = SEED_REVIEWS.filter(function (r) { return r.cafeId === cafeId; });
    var mine = myStoredReviews().filter(function (r) { return r.cafeId === cafeId; });
    return list.concat(mine).sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  // 평균 별점과 리뷰 수
  function statsOf(cafeId) {
    var list = reviewsOf(cafeId);
    var sum = 0;
    for (var i = 0; i < list.length; i += 1) sum += list[i].rating;
    return {
      count: list.length,
      avg: list.length ? Math.round((sum / list.length) * 10) / 10 : 0,
      list: list
    };
  }

  function totalReviewCount() {
    return SEED_REVIEWS.length + myStoredReviews().length;
  }

  // 즐겨찾기: 모든 사용자가 찍은 수 + 기본(예시) 수
  function favoriteCountOf(cafeId) {
    var extra = store.keys('fav:').filter(function (key) {
      return key.slice(-(cafeId.length + 1)) === ':' + cafeId && store.get(key) === true;
    }).length;
    var cafe = findCafe(cafeId);
    return (cafe ? cafe.favs : 0) + extra;
  }

  function isFavorite(cafeId) {
    if (!state.session) return false;
    return store.get('fav:' + state.session.id + ':' + cafeId) === true;
  }

  function myFavoriteCafes() {
    if (!state.session) return [];
    var prefix = 'fav:' + state.session.id + ':';
    return store.keys(prefix)
      .filter(function (key) { return store.get(key) === true; })
      .map(function (key) { return key.slice(prefix.length); })
      .filter(function (id) { return !!findCafe(id); });
  }

  function toggleFavorite(cafeId) {
    var cafe = findCafe(cafeId);
    if (!cafe) return;
    if (!state.session) {
      state.pendingAuth = {
        type: 'fav',
        cafeId: cafeId,
        reopen: (state.modal.type === 'cafe' && state.modal.cafeId === cafeId) ? cafeId : ''
      };
      openAuthModal('찜하려면 로그인이 필요합니다', '찜한 카페는 마이페이지에 모아 볼 수 있습니다.');
      return;
    }
    var key = 'fav:' + state.session.id + ':' + cafeId;
    var on = store.get(key) === true;
    if (on) {
      store.remove(key);
      toast('찜 목록에서 뺐습니다');
    } else {
      store.set(key, true);
      toast(cafe.name + '을(를) 찜했습니다');
    }
    renderAll();
    if (state.modal.type === 'cafe' && state.modal.cafeId === cafeId) renderCafeDetail(cafeId, true);
  }

  /* ==========================================================
     6. 화면(뷰) 전환
     ========================================================== */

  var VIEWS = ['home', 'find', 'community', 'mypage'];

  function setView(view, opts) {
    if (VIEWS.indexOf(view) === -1) return;
    state.view = view;

    $$('[data-view-panel]').forEach(function (panel) {
      var on = panel.getAttribute('data-view-panel') === view;
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });

    $$('[data-view]').forEach(function (btn) {
      var on = btn.getAttribute('data-view') === view;
      btn.classList.toggle('is-active', on);
      if (btn.classList.contains('gnb__link')) {
        btn.setAttribute('aria-current', on ? 'page' : 'false');
      }
    });

    if (view === 'mypage') renderMypage();
    if (view === 'community') renderCommunity();
    if (view === 'home') renderHome();
    if (view === 'find') renderGrid();

    if (!opts || opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function scrollToSection(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var top = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 84;
    window.scrollTo({ top: top > 0 ? top : 0, behavior: 'smooth' });
  }

  /* ==========================================================
     7. 홈 — 소개 · 취향 알고리즘 추천 · 인기 랭킹
     ========================================================== */

  function renderStats() {
    var s1 = $('#statCafes'); if (s1) s1.textContent = CAFES.length + '곳';
    var s2 = $('#statReviews'); if (s2) s2.textContent = totalReviewCount() + '개';
    var s3 = $('#statPosts'); if (s3) s3.textContent = allPosts().length + '개';
  }

  // ---- 취향 추천 (가중치 매칭) ----
  function renderRecChips() {
    var html = '';
    PURPOSES.forEach(function (p) {
      var on = state.rec.purpose === p.key;
      html += '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-rec="purpose" data-value="' + esc(p.key) + '" aria-pressed="' + on + '">' +
        esc(p.label) + '</button>';
    });
    $('#recPurpose').innerHTML = html;

    html = MOODS.map(function (m) {
      var on = state.rec.mood === m.key;
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-rec="mood" data-value="' + esc(m.key) + '" aria-pressed="' + on + '">' +
        esc(m.label) + '</button>';
    }).join('');
    $('#recMood').innerHTML = html;

    html = COMPANIONS.map(function (c) {
      var on = state.rec.companion === c.key;
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-rec="companion" data-value="' + esc(c.key) + '" aria-pressed="' + on + '">' +
        esc(c.label) + '</button>';
    }).join('');
    $('#recCompanion').innerHTML = html;
  }

  /*
    점수 계산 — 고른 질문의 배점 합계를 만점으로 하고 100%로 환산합니다.
      목적 40 · 분위기 30 · 함께 가는 사람 20 · 평점·리뷰 가산점 10
    (질문을 덜 골랐다면 그 항목은 만점에서 빠지므로, 하나만 골라도 100%가 나올 수 있습니다)
  */
  function scoreCafe(cafe, pref) {
    var s = statsOf(cafe.id);
    var items = [];
    var total = 0;
    var max = 0;

    var pHit = !!pref.purpose && cafe.purposes.indexOf(pref.purpose) !== -1;
    max += 40;
    if (pHit) total += 40;
    items.push({ label: '목적', got: pHit ? 40 : 0, max: 40 });

    var mHit = false;
    if (pref.mood) {
      max += 30;
      mHit = cafe.moods.indexOf(pref.mood) !== -1;
      if (mHit) total += 30;
      items.push({ label: '분위기', got: mHit ? 30 : 0, max: 30 });
    }

    var cHit = false;
    if (pref.companion) {
      max += 20;
      cHit = (cafe.companions || []).indexOf(pref.companion) !== -1;
      if (cHit) total += 20;
      items.push({ label: '동행', got: cHit ? 20 : 0, max: 20 });
    }

    // 평점·리뷰 가산점 (최대 10점)
    var bonus = Math.max(0, Math.min(10, Math.round((s.avg - 3.6) * 5) + Math.min(3, Math.floor(s.count / 2))));
    max += 10;
    total += bonus;
    items.push({ label: '평점·리뷰', got: bonus, max: 10 });

    var pct = Math.max(0, Math.min(100, Math.round((total / max) * 100)));

    var phrases = [];
    if (pHit) phrases.push(purposeOf(pref.purpose).phrase);
    if (mHit) phrases.push(moodOf(pref.mood).phrase);
    if (cHit) phrases.push(companionOf(pref.companion).phrase);
    var reason = phrases.length
      ? phrases.slice(0, 3).join(' · ')
      : '고른 조건과는 조금 다르지만 평점과 리뷰가 좋은 곳입니다';

    return { cafe: cafe, total: total, max: max, pct: pct, items: items, reason: reason, stats: s };
  }

  function recCardHTML(item, idx) {
    var cafe = item.cafe;
    var s = item.stats;
    var favOn = isFavorite(cafe.id);
    var bars = item.items.map(function (it) {
      var percent = it.max ? Math.round((it.got / it.max) * 100) : 0;
      return '<div class="bar">' +
        '<span class="bar__label">' + esc(it.label) + '</span>' +
        '<span class="bar__track"><span class="bar__fill" style="width:' + percent + '%"></span></span>' +
        '<span class="bar__value">' + it.got + '/' + it.max + '</span>' +
        '</div>';
    }).join('');

    return '<article class="rec">' +
      '<span class="rec__rank" aria-hidden="true">' + ('0' + (idx + 1)).slice(-2) + '</span>' +
      '<div class="rec__media">' +
        '<img src="' + esc(cafe.img) + '" alt="' + esc(cafe.name) + ' 매장 사진" width="640" height="480" loading="lazy" decoding="async">' +
        '<button class="fav fav--sm' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '" aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>' +
      '</div>' +
      '<div class="rec__body">' +
        '<div class="rec__top">' +
          '<h3 class="rec__name">' + esc(cafe.name) + '</h3>' +
          '<p class="rec__pct"><b>' + item.pct + '</b><span>% 일치</span></p>' +
        '</div>' +
        '<p class="rec__meta">' + esc(placeOf(cafe)) + ' · ' + esc(priceBandOf(cafe.price).short) + ' · ★ ' + (s.avg ? s.avg.toFixed(1) : '–') + ' · 리뷰 ' + s.count + '</p>' +
        '<p class="rec__reason"><span class="rec__reason-label">추천 이유</span>' + esc(item.reason) + '</p>' +
        '<div class="bars">' + bars + '</div>' +
        '<div class="rec__foot">' +
          '<button class="link link--arrow" type="button" data-open-cafe="' + esc(cafe.id) + '">메뉴 · 리뷰 보기</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function recommend(scrollToResult) {
    var pref = state.rec;
    var empty = $('#recEmpty');
    var box = $('#recResultBox');
    if (!pref.purpose) {
      empty.hidden = false;
      box.hidden = true;
      return;
    }

    var scored = CAFES.map(function (cafe) { return scoreCafe(cafe, pref); });
    scored.sort(function (a, b) {
      return b.pct - a.pct ||
        b.stats.avg - a.stats.avg ||
        favoriteCountOf(b.cafe.id) - favoriteCountOf(a.cafe.id);
    });
    var top = scored.slice(0, 3);

    var chips = '<span class="chip chip--tag">' + esc(purposeOf(pref.purpose).label) + '</span>';
    if (pref.mood) chips += '<span class="chip chip--tag">' + esc(moodOf(pref.mood).label) + '</span>';
    if (pref.companion) chips += '<span class="chip chip--tag">' + esc(companionOf(pref.companion).label) + '</span>';

    $('#recSummary').innerHTML =
      '<p class="rec-summary__label">선택한 취향</p>' +
      '<div class="rec-summary__chips">' + chips + '</div>' +
      '<p class="rec-summary__note">목적 40 · 분위기 30 · 동행 20 · 평점 가산 10점 기준</p>';

    $('#recCards').innerHTML = top.map(recCardHTML).join('');
    empty.hidden = true;
    box.hidden = false;

    if (scrollToResult) {
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // ---- 인기 랭킹 ----
  function rankingScore(cafe, mode) {
    var s = statsOf(cafe.id);
    var base = s.avg * 20 + favoriteCountOf(cafe.id) / 100 + s.count * 1.5;
    if (mode !== 'live') return base;
    var mine = myStoredReviews().filter(function (r) { return r.cafeId === cafe.id; }).length;
    var liveBonus = mine * 6 + (isFavorite(cafe.id) ? 3 : 0);
    return base + liveBonus;
  }

  function renderRanking() {
    var listEl = $('#rankingList');
    if (!listEl) return;
    var ranked = sortByDesc(CAFES, function (c) { return rankingScore(c, state.rankingMode); }).slice(0, 5);

    listEl.innerHTML = ranked.map(function (cafe, idx) {
      var s = statsOf(cafe.id);
      return '<li class="rank__item">' +
        '<button class="rank__btn" type="button" data-open-cafe="' + esc(cafe.id) + '">' +
          '<span class="rank__num" aria-label="' + (idx + 1) + '위">' + ('0' + (idx + 1)).slice(-2) + '</span>' +
          '<span class="rank__thumb"><img src="' + esc(cafe.img) + '" alt="" width="120" height="90" loading="lazy" decoding="async"></span>' +
          '<span class="rank__main">' +
            '<span class="rank__name">' + esc(cafe.name) + '</span>' +
            '<span class="rank__sub">' + esc(placeOf(cafe)) + ' · ' + esc(cafe.oneline) + '</span>' +
          '</span>' +
          '<span class="rank__meta">' +
            '<span class="rank__rating">★ ' + (s.avg ? s.avg.toFixed(1) : '–') + '</span>' +
            '<span class="rank__count">리뷰 ' + s.count + '</span>' +
            '<span class="rank__count">찜 ' + favoriteCountOf(cafe.id).toLocaleString('ko-KR') + '</span>' +
          '</span>' +
        '</button>' +
      '</li>';
    }).join('');

    $$('[data-ranking]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-ranking') === state.rankingMode);
      btn.setAttribute('aria-pressed', btn.getAttribute('data-ranking') === state.rankingMode);
    });

    var meta = $('#rankingMeta');
    if (meta) {
      meta.textContent = '인기 점수 = 평점 × 20 + 찜 ÷ 100 + 리뷰 × 1.5 · ' +
        (state.rankingMode === 'weekly' ? '이번 주 집계' : '실시간 집계') +
        ' · ' + formatDate(new Date().toISOString()) + ' 기준';
    }
  }

  function renderHome() {
    renderStats();
    renderRecChips();
    renderRanking();
    if (state.rec.purpose) recommend(false);
  }

  /* ==========================================================
     7-1. 홈 히어로 — 커뮤니티 사진 피드 랜덤 자동 가로 슬라이드
     - 페이지를 열 때마다 커뮤니티 사진 피드(시드 + 내가 올린 사진)에서
       서로 다른 사진을 섞어 6장을 뽑아 1.8초마다 경쾌하게 옆으로 넘깁니다.
     - 마지막 장에서는 첫 장 복제 슬라이드로 이어 붙여 끊김 없이 순환합니다.
     ========================================================== */

  var HERO_SLIDE_COUNT = 6;
  var HERO_INTERVAL = 1800;
  var HERO_SLIDE_MS = 400;

  var hero = { count: 0, index: 0, timer: null, settleTimer: null, paused: false, animating: false };

  function shuffleList(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // 커뮤니티에 보이는 사진 피드에서 사진을 모읍니다 (같은 사진은 한 번만)
  function heroPhotoPool() {
    var seen = {};
    var out = [];
    allFeeds().forEach(function (f) {
      // 한 게시물에 사진이 여러 장이면 그 사진도 모두 슬라이드 후보에 넣습니다
      feedPhotosOf(f).forEach(function (src) {
        if (!src || seen[src]) return;
        seen[src] = true;
        out.push({
          img: src,
          alt: (f.cafe ? f.cafe + ' · ' : '') + (f.caption || '카페 풍경 사진')
        });
      });
    });
    return out;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function heroSetTransform(index, animate) {
    var track = $('#heroTrack');
    if (!track) return;
    if (!animate) track.classList.add('is-noanim');
    track.style.transform = 'translateX(' + (-index * 100) + '%)';
    if (!animate) {
      void track.offsetWidth; // 되감기 없이 바로 이동
      track.classList.remove('is-noanim');
    }
  }

  function renderHeroDots() {
    var active = hero.count ? hero.index % hero.count : 0;
    $$('#heroDots .hero__dot').forEach(function (dot) {
      var on = Number(dot.getAttribute('data-hero-dot')) === active;
      dot.classList.toggle('is-active', on);
      if (on) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function heroGoNext() {
    if (hero.count < 2 || hero.animating) return;
    var next = hero.index + 1;
    hero.animating = true;
    hero.index = next;
    heroSetTransform(next, true);
    renderHeroDots();
    if (hero.settleTimer) clearTimeout(hero.settleTimer);
    hero.settleTimer = setTimeout(function () {
      hero.animating = false;
      if (hero.index >= hero.count) {
        hero.index = 0;
        heroSetTransform(0, false);
        renderHeroDots();
      }
    }, HERO_SLIDE_MS + 60);
  }

  function heroGoTo(target) {
    if (hero.count < 2) return;
    var index = Number(target);
    if (isNaN(index) || index < 0 || index >= hero.count) return;
    if (hero.index >= hero.count) { // 첫 장 복제 슬라이드에 있으면 먼저 처음으로 되돌립니다
      hero.index = 0;
      heroSetTransform(0, false);
      hero.animating = false;
    }
    if (index === hero.index) return;
    hero.animating = false;
    hero.index = index;
    heroSetTransform(index, true);
    renderHeroDots();
    if (hero.settleTimer) clearTimeout(hero.settleTimer);
    hero.settleTimer = setTimeout(function () { hero.animating = false; }, HERO_SLIDE_MS + 60);
    restartHeroAuto();
  }

  function startHeroAuto() {
    stopHeroAuto();
    if (hero.count < 2 || prefersReducedMotion()) return;
    hero.timer = setInterval(function () {
      if (hero.paused || document.hidden) return;
      heroGoNext();
    }, HERO_INTERVAL);
  }

  function stopHeroAuto() {
    if (hero.timer) { clearInterval(hero.timer); hero.timer = null; }
  }

  function restartHeroAuto() {
    if (hero.timer) startHeroAuto(); // 자동 넘김이 켜져 있을 때만 시간을 다시 셉니다
  }

  function initHeroSlides() {
    var track = $('#heroTrack');
    var dots = $('#heroDots');
    var wrap = $('#heroSlides');
    if (!track) return;

    var picks = shuffleList(heroPhotoPool()).slice(0, HERO_SLIDE_COUNT);
    if (!picks.length) picks = [{ img: 'assets/hero.jpg', alt: '카페모아 대표 사진' }];

    hero.count = picks.length;
    hero.index = 0;
    hero.animating = false;

    var slides = picks.map(function (p, i) {
      return '<div class="hero__slide" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + picks.length + '">' +
        '<img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '"' +
          (i === 0 ? ' fetchpriority="high"' : '') + ' decoding="async">' +
      '</div>';
    }).join('');
    if (picks.length > 1) {
      // 마지막 장 다음에 첫 장을 복제해 두어 끊김 없이 처음으로 이어집니다
      slides += '<div class="hero__slide hero__slide--clone" aria-hidden="true">' +
        '<img src="' + esc(picks[0].img) + '" alt="" decoding="async"></div>';
    }
    track.innerHTML = slides;

    if (dots) {
      dots.hidden = hero.count < 2;
      dots.innerHTML = picks.map(function (p, i) {
        return '<button class="hero__dot' + (i === 0 ? ' is-active' : '') + '" type="button" data-hero-dot="' + i + '" aria-label="' + (i + 1) + '번째 사진 보기"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
      }).join('');
    }

    heroSetTransform(0, false);
    startHeroAuto();

    if (wrap) {
      wrap.addEventListener('mouseenter', function () { hero.paused = true; });
      wrap.addEventListener('mouseleave', function () { hero.paused = false; });
      // 키보드로 초점이들어왔 때만 멈춥니다. 마우스로 인디케이터 점을 눌렀을 때는 계속 이어집니다.
      wrap.addEventListener('focusin', function (e) {
        var el = e.target;
        hero.paused = !!(el && el.matches && el.matches(':focus-visible'));
      });
      wrap.addEventListener('focusout', function () { hero.paused = false; });
    }
  }

  /* ==========================================================
     8. 카페 찾기 — 조건 검색 필터
     ========================================================== */

  /* --- 분위기 #해시태그 검색 ---------------------------------
     카페가 가진 분위기·특징 태그는 물론, 사람들이 리뷰·사진 피드·게시글에
     남긴 #해시태그까지 한 번에 인덱싱해 카페를 찾습니다.
     새 글·피드·리뷰에 #새태그를 쓰면 다시 그릴 때 바로 목록에 들어갑니다. */

  function tagLabel(raw) {
    return String(raw === null || raw === undefined ? '' : raw).replace(/#/g, '').replace(/\s+/g, '').trim();
  }

  function tagKey(raw) {
    return tagLabel(raw).toLowerCase();
  }

  // 검색창 입력 — '#일본풍, 다다미 우드톤' 을 ['일본풍','다다미','우드톤'] 으로
  function parseTags(raw) {
    var out = [];
    var seen = {};
    String(raw === null || raw === undefined ? '' : raw).split(/[\s,#]+/).forEach(function (word) {
      var label = tagLabel(word);
      var key = label.toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = true;
      out.push(label);
    });
    return out;
  }

  // 본문에서 #해시태그만 뽑아냅니다
  function hashtagsIn(text) {
    var out = [];
    var re = /#([0-9A-Za-z가-힣_]{1,20})/g;
    var s = String(text === null || text === undefined ? '' : text);
    var m;
    while ((m = re.exec(s)) !== null) out.push(m[1]);
    return out;
  }

  function cafeByName(name) {
    var target = String(name || '').trim();
    if (!target) return null;
    for (var i = 0; i < CAFES.length; i += 1) {
      if (CAFES[i].name === target) return CAFES[i];
    }
    for (var j = 0; j < CAFES.length; j += 1) {
      if (target.indexOf(CAFES[j].name) !== -1 || CAFES[j].name.indexOf(target) !== -1) return CAFES[j];
    }
    return null;
  }

  // 글 본문에 이름이 나오는 카페들 (게시글은 카페를 직접 고르지 않으므로)
  function cafesMentionedIn(text) {
    var s = String(text || '');
    return CAFES.filter(function (c) { return s.indexOf(c.name) !== -1; });
  }

  // 카페 자체의 분위기·특징 태그
  function cafeVocab(cafe) {
    var out = [];
    cafe.moods.forEach(function (key) {
      if (MOOD_VOCAB[key]) out = out.concat(MOOD_VOCAB[key]);
    });
    cafe.purposes.forEach(function (key) {
      if (PURPOSE_VOCAB[key]) out = out.concat(PURPOSE_VOCAB[key]);
    });
    cafe.tags.forEach(function (tag) { out.push(tag); });
    return out;
  }

  // 사람들이 남긴 해시태그 — [{ tag, cafeIds }]
  function contentHashtagRefs() {
    var rows = [];

    // 리뷰: 본문에 남긴 해시태그, 대상 카페는 리뷰가 달린 카페
    SEED_REVIEWS.concat(myStoredReviews()).forEach(function (r) {
      var tags = hashtagsIn(r.text);
      tags.forEach(function (t) { rows.push({ tag: t, cafeIds: [r.cafeId] }); });
    });

    // 사진 피드: 한 줄 기록의 해시태그, 대상은 피드에 적힌 카페
    allFeeds().forEach(function (f) {
      var tags = hashtagsIn(f.caption);
      if (!tags.length) return;
      var cafe = cafeByName(f.cafe);
      var ids = cafe ? [cafe.id] : [];
      tags.forEach(function (t) { rows.push({ tag: t, cafeIds: ids }); });
    });

    // 게시글: 제목·본문의 해시태그, 대상은 본문에 이름이 나오는 카페
    allPosts().forEach(function (p) {
      var text = (p.title || '') + ' ' + (p.body || '');
      var tags = hashtagsIn(text);
      if (!tags.length) return;
      var ids = cafesMentionedIn(text).map(function (c) { return c.id; });
      tags.forEach(function (t) { rows.push({ tag: t, cafeIds: ids }); });
    });

    return rows;
  }

  // 해시태그 사전 (사람들이 남긴 태그 + 카페 분위기·특징 태그) — 검색 추천용
  function suggestionPool() {
    var map = {};
    contentHashtagRefs().forEach(function (row) {
      var key = tagKey(row.tag);
      if (!key) return;
      var label = tagLabel(row.tag);
      var item = map[key];
      if (!item) item = map[key] = { key: key, label: label, count: 0 };
      item.count += 1;
      if (label && label.length < item.label.length) item.label = label;
    });
    CAFES.forEach(function (cafe) {
      cafeVocab(cafe).forEach(function (word) {
        var key = tagKey(word);
        if (!key || map[key]) return;
        map[key] = { key: key, label: tagLabel(word), count: 0 };
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  // 사람들이 자주 남긴 해시태그 (빈도순)
  function popularHashtags(limit) {
    return suggestionPool()
      .filter(function (t) { return t.count > 0; })
      .sort(function (a, b) {
        return b.count - a.count || a.label.length - b.label.length || a.label.localeCompare(b.label);
      })
      .slice(0, limit || 10);
  }

  // 카페별 해시태그 키 묶음 (분위기·특징 + 그 카페에 남겨진 사람들 해시태그)
  function cafeHashtagMap() {
    var map = {};
    CAFES.forEach(function (cafe) {
      map[cafe.id] = cafeVocab(cafe).map(tagKey).filter(Boolean);
    });
    contentHashtagRefs().forEach(function (row) {
      var key = tagKey(row.tag);
      if (!key) return;
      row.cafeIds.forEach(function (id) {
        if (map[id] && map[id].indexOf(key) === -1) map[id].push(key);
      });
    });
    return map;
  }

  // '#일본풍' ↔ '일본풍다다미' 처럼 낱말이 겹치면 같은 태그로 봅니다.
  // 너무 짧은 낱말(햇살·우드)이 다른 태그를 모두 끌어오지 않도록 한쪽만 허용합니다.
  function tagMatchesCafe(searchKey, cafeKey) {
    if (!searchKey) return true;
    if (cafeKey === searchKey) return true;
    if (searchKey.length >= 2 && cafeKey.indexOf(searchKey) !== -1) return true;
    if (cafeKey.length >= 3 && searchKey.indexOf(cafeKey) !== -1) return true;
    return false;
  }

  // 본문 속 #해시태그를 누를 수 있는 버튼으로 (HTML 이스케이프 포함)
  function hashtagButton(raw) {
    var label = tagLabel(raw);
    if (!label) return '';
    return '<button class="htag-inline" type="button" data-hashtag="' + esc(label) + '">#' + esc(label) + '</button>';
  }

  function linkifyHashtags(text) {
    var s = String(text === null || text === undefined ? '' : text);
    var out = '';
    var last = 0;
    var re = /#([0-9A-Za-z가-힣_]{1,20})/g;
    var m;
    while ((m = re.exec(s)) !== null) {
      out += esc(s.slice(last, m.index)) + hashtagButton(m[1]);
      last = m.index + m[0].length;
    }
    return out + esc(s.slice(last));
  }

  function hasTag(label) {
    var key = tagKey(label);
    return state.tags.some(function (t) { return tagKey(t) === key; });
  }

  function toggleTag(label) {
    var key = tagKey(label);
    if (!key) return;
    var found = -1;
    state.tags.forEach(function (t, i) { if (tagKey(t) === key) found = i; });
    if (found === -1) {
      // 추천 태그를 누를 때 입력 중이던 앞글자('야외')는 지우고 완성된 태그로 바꿉니다
      state.tags = state.tags.filter(function (t) {
        var k = tagKey(t);
        return k === key || key.indexOf(k) !== 0;
      });
      state.tags.push(tagLabel(label));
    } else {
      state.tags.splice(found, 1);
    }
    syncTagInput();
  }

  function syncTagInput() {
    var input = $('#tagInput');
    if (input) input.value = state.tags.map(function (t) { return '#' + tagLabel(t); }).join(' ');
    var clearBtn = $('#clearTags');
    if (clearBtn) clearBtn.hidden = !state.tags.length;
  }

  // 인기 해시태그 칩 + 입력 중 추천 태그
  function renderHashtagFilter() {
    var box = $('#tagPopular');
    if (box) {
      var list = popularHashtags(10);
      box.innerHTML = list.map(function (t) {
        var on = hasTag(t.label);
        return '<button class="htag' + (on ? ' is-active' : '') + '" type="button" data-tag="' + esc(t.label) + '" aria-pressed="' + on + '">' +
          '#' + esc(t.label) + '<span class="htag__n">' + t.count + '</span></button>';
      }).join('');
    }

    var input = $('#tagInput');
    var sugBox = $('#tagSuggest');
    var clearBtn = $('#clearTags');
    if (clearBtn) clearBtn.hidden = !state.tags.length;
    if (!input || !sugBox) return;

    var token = (input.value.match(/[^\s,]+$/) || [''])[0].replace(/^#+/, '');
    var key = tagKey(token);
    if (!key) { sugBox.hidden = true; sugBox.innerHTML = ''; return; }

    var hits = suggestionPool().filter(function (t) {
      return t.key !== key && t.key.indexOf(key) !== -1 && !hasTag(t.key);
    }).sort(function (a, b) {
      var ap = a.key.indexOf(key) === 0 ? 1 : 0;
      var bp = b.key.indexOf(key) === 0 ? 1 : 0;
      return bp - ap || b.count - a.count || a.label.length - b.label.length;
    }).slice(0, 6);

    if (!hits.length) { sugBox.hidden = true; sugBox.innerHTML = ''; return; }
    sugBox.hidden = false;
    sugBox.innerHTML = '<span class="tagsearch__suggest-label">이 태그로 찾기</span>' + hits.map(function (t) {
      return '<button class="htag htag--sm" type="button" data-tag="' + esc(t.label) + '" aria-pressed="false">' +
        '#' + esc(t.label) + (t.count ? '<span class="htag__n">' + t.count + '</span>' : '') + '</button>';
    }).join('');
  }

  // 커뮤니티·상세의 #해시태그를 누르면 카페 찾기로 이동해 바로 검색합니다
  function searchHashtag(raw) {
    var label = tagLabel(raw);
    if (!label) return;
    state.tags = [label];
    syncTagInput();
    // 해시태그로 찾아왔을 때는 카드 목록으로 보여 줍니다 (지도 보기 중이었다면 목록으로 전환)
    if (state.findMode !== 'list') setFindMode('list');
    if (isModalOpen()) closeModal();
    setView('find', { scroll: false });
    renderFilterChips();
    renderGrid();
    var row = $('.filters__row--hashtag');
    if (row) {
      var gnb = $('.gnb');
      var gap = (gnb ? gnb.getBoundingClientRect().height : 76) + 18;
      var top = row.getBoundingClientRect().top + (window.pageYOffset || 0) - gap;
      window.scrollTo({ top: top > 0 ? top : 0, behavior: 'smooth' });
    }
  }

  // 1단계 권역 칩 + 2단계 세부 지역 칩
  function renderRegionChips() {
    var areaBox = $('#areaChips');
    var distBox = $('#districtChips');
    if (!areaBox || !distBox) return;

    var html = '<button class="chip chip--area' + (!state.area ? ' is-active' : '') + '" type="button" data-area="전체" aria-pressed="' + (!state.area) + '">' +
      '전체<span class="chip__count">' + CAFES.length + '</span></button>';
    html += AREAS.map(function (a) {
      var on = state.area === a.key;
      return '<button class="chip chip--area' + (on ? ' is-active' : '') + '" type="button" data-area="' + esc(a.key) + '" aria-pressed="' + on + '">' +
        esc(a.key) + '<span class="chip__count">' + countInArea(a.key) + '</span></button>';
    }).join('');
    areaBox.innerHTML = html;

    if (!state.area) {
      distBox.innerHTML = '<span class="subarea__hint">권역을 고르면 세부 지역이 여기에 나타납니다</span>';
      var emptyWrap = $('#districtWrap');
      if (emptyWrap) emptyWrap.classList.add('is-empty');
      return;
    }
    var filledWrap = $('#districtWrap');
    if (filledWrap) filledWrap.classList.remove('is-empty');

    var districts = districtsOf(state.area);
    var distHTML = '<button class="chip chip--district' + (!state.district ? ' is-active' : '') + '" type="button" data-district="전체" aria-pressed="' + (!state.district) + '">' +
      esc(state.area) + ' 전체<span class="chip__count">' + countInArea(state.area) + '</span></button>';
    distHTML += districts.map(function (d) {
      var on = state.district === d.key;
      return '<button class="chip chip--district' + (on ? ' is-active' : '') + '" type="button" data-district="' + esc(d.key) + '" aria-pressed="' + on + '">' +
        esc(d.key) + (d.sub ? '<span class="chip__sub">' + esc(d.sub) + '</span>' : '') +
        '<span class="chip__count">' + countInDistrict(state.area, d.key) + '</span></button>';
    }).join('');
    distBox.innerHTML = distHTML;
  }

  function renderFilterChips() {
    renderRegionChips();
    renderPricePresets();
    renderPriceRange();

    var html = MOODS.map(function (m) {
      var n = CAFES.filter(function (c) { return c.moods.indexOf(m.key) !== -1; }).length;
      var on = state.moods.indexOf(m.key) !== -1;
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-mood="' + esc(m.key) + '" aria-pressed="' + on + '">' +
        esc(m.label) + '<span class="chip__count">' + n + '</span></button>';
    }).join('');
    $('#moodChips').innerHTML = html;

    // 메뉴 카테고리 — 카페가 실제로 다루는 메뉴(커피·차·베이커리·디저트)로 좁힙니다
    html = '<button class="chip' + (!state.menuCat ? ' is-active' : '') + '" type="button" data-menu-cat="전체" aria-pressed="' + (!state.menuCat) + '">전체</button>' +
      MENU_CATEGORIES.map(function (cat) {
        var n = CAFES.filter(function (c) { return (c.menuCats || []).indexOf(cat) !== -1; }).length;
        var on = state.menuCat === cat;
        return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-menu-cat="' + esc(cat) + '" aria-pressed="' + on + '">' +
          esc(cat) + '<span class="chip__count">' + n + '</span></button>';
      }).join('');
    var menuCatBox = $('#menuCatChips');
    if (menuCatBox) menuCatBox.innerHTML = html;

    renderHashtagFilter();

    var clearBtn = $('#clearSearch');
    if (clearBtn) clearBtn.hidden = state.query === '';
  }

  function matchesQuery(cafe, q) {
    if (!q) return true;
    var d = districtEntry(cafe.area, cafe.district);
    var hay = [cafe.name, cafe.area, cafe.district, cafe.region, d && d.sub ? d.sub : '', cafe.sig, cafe.oneline, cafe.desc]
      .concat(cafe.tags)
      .concat((cafe.menu || []).map(function (m) { return m.name; }))
      .concat(cafe.purposes.map(function (p) { var o = purposeOf(p); return o ? o.label : ''; }))
      .concat(cafe.moods.map(function (m) { var o = moodOf(m); return o ? o.label : ''; }))
      .concat((cafe.companions || []).map(function (c) { var o = companionOf(c); return o ? o.label : ''; }))
      .join(' ')
      .toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function filteredCafes() {
    var q = state.query.trim().toLowerCase();
    var tagKeys = state.tags.map(tagKey).filter(Boolean);
    var tagMap = tagKeys.length ? cafeHashtagMap() : null;
    return CAFES.filter(function (cafe) {
      if (state.area && cafe.area !== state.area) return false;
      if (state.district && cafe.district !== state.district) return false;
      if (!priceInRange(cafe.price, state.priceMin, state.priceMax)) return false;
      if (state.moods.length && !cafe.moods.some(function (m) { return state.moods.indexOf(m) !== -1; })) return false;
      if (state.menuCat && (cafe.menuCats || []).indexOf(state.menuCat) === -1) return false;
      if (tagKeys.length) {
        var cafeKeys = (tagMap && tagMap[cafe.id]) || [];
        var ok = tagKeys.every(function (t) {
          return cafeKeys.some(function (k) { return tagMatchesCafe(t, k); });
        });
        if (!ok) return false;
      }
      return matchesQuery(cafe, q);
    });
  }

  function popularityOf(cafe) {
    var s = statsOf(cafe.id);
    return s.avg * 20 + favoriteCountOf(cafe.id) / 100 + s.count * 1.5;
  }

  function sortCafes(list) {
    var arr = list.slice();
    switch (state.sort) {
      case 'rating':
        arr.sort(function (a, b) { return statsOf(b.id).avg - statsOf(a.id).avg || popularityOf(b) - popularityOf(a); });
        break;
      case 'reviews':
        arr.sort(function (a, b) { return statsOf(b.id).count - statsOf(a.id).count; });
        break;
      case 'favorites':
        arr.sort(function (a, b) { return favoriteCountOf(b.id) - favoriteCountOf(a.id); });
        break;
      case 'price':
        arr.sort(function (a, b) { return a.price - b.price; });
        break;
      default:
        arr.sort(function (a, b) { return popularityOf(b) - popularityOf(a); });
    }
    return arr;
  }

  function cafeCardHTML(cafe) {
    var s = statsOf(cafe.id);
    var favOn = isFavorite(cafe.id);
    return '<article class="card">' +
      '<div class="card__media">' +
        '<button class="card__photo" type="button" data-open-cafe="' + esc(cafe.id) + '" aria-label="' + esc(cafe.name) + ' 상세 보기">' +
          '<img src="' + esc(cafe.img) + '" alt="' + esc(cafe.name) + ' 매장 사진" width="640" height="480" loading="lazy" decoding="async">' +
        '</button>' +
        '<span class="card__region">' + esc(cafe.region) + '</span>' +
        '<button class="fav' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '" aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>' +
      '</div>' +
      '<div class="card__body">' +
        '<div class="card__top">' +
          '<h3 class="card__name"><button class="card__name-btn" type="button" data-open-cafe="' + esc(cafe.id) + '">' + esc(cafe.name) + '</button></h3>' +
          ratingHTML(s.avg) +
        '</div>' +
        '<p class="card__sub">' + esc(cafe.oneline) + '</p>' +
        '<p class="card__meta">' + esc(cafe.priceLabel || '아메리카노') + ' ' + won(cafe.price) + ' · ' + esc(placeOf(cafe)) + ' · ' + esc(moodLabels(cafe)) + '</p>' +
      '</div>' +
    '</article>';
  }

  function renderGrid() {
    var list = sortCafes(filteredCafes());
    var grid = $('#cafeGrid');
    if (!grid) return;
    grid.innerHTML = list.map(cafeCardHTML).join('');
    grid.hidden = state.findMode === 'map';

    $('#resultCount').textContent = '총 ' + list.length + '곳';
    $('#emptyState').hidden = list.length !== 0 || state.findMode === 'map';
    if (state.findMode === 'map') renderMap();

    var bits = [];
    if (state.query.trim()) bits.push('“' + state.query.trim() + '”');
    if (state.tags.length) bits.push(state.tags.map(function (t) { return '#' + tagLabel(t); }).join(' '));
    if (state.district) bits.push(state.area + ' ' + state.district);
    else if (state.area) bits.push(state.area + ' 전체');
    if (!priceRangeIsFull()) bits.push(won(state.priceMin) + ' ~ ' + won(state.priceMax));
    state.moods.forEach(function (k) {
      MOODS.forEach(function (m) { if (m.key === k) bits.push(m.label); });
    });
    if (state.menuCat) bits.push('메뉴 · ' + state.menuCat);

    var summary = $('#filterSummary');
    if (bits.length) {
      summary.innerHTML = '<b>' + esc(bits.join(' · ')) + '</b> 조건으로 총 ' + list.length + '곳을 찾았습니다';
    } else {
      summary.innerHTML = '전체 ' + CAFES.length + '곳입니다. 조건을 골라 좁혀 보세요.';
    }
  }

  /* ==========================================================
     8-2. 카페 지도 보기 — 페이지 안의 인라인 SVG 대한민국 지도
     - 외부 지도 서비스(네이버지도·카카오맵)로 나가지 않고 사이트 안에서 해결합니다.
     - 지금 필터에 맞는 카페만 권역 좌표 위에 핀으로 찍고, 핀을 누르면 미리보기 카드가 뜹니다.
     - 찜한 카페만 모아 보는 필터(하트 핀)를 제공합니다.
     ========================================================== */

  // 지도에 그릴 카페 — 조건 검색 결과 + (찜 필터가 켜져 있으면) 내가 찜한 카페만
  function mapCafeList() {
    var list = filteredCafes();
    if (state.mapFav && state.session) {
      var favIds = myFavoriteCafes();
      list = list.filter(function (c) { return favIds.indexOf(c.id) !== -1; });
    }
    return list;
  }

  function mapPinMarkup(cafe, x, y) {
    var on = state.mapCafeId === cafe.id;
    var fav = isFavorite(cafe.id);
    var label = cafe.name + ' · ' + placeOf(cafe) + (fav ? ' · 찜한 카페' : '');
    var shape = state.mapFav
      ? '<path class="mpin__heart" d="M0 5.4C-6 1-7.1-3.7-3.8-5.3-1.9-6.1-0.6-5 0-3.9 0.6-5 1.9-6.1 3.8-5.3 7.1-3.7 6 1 0 5.4Z"></path>'
      : '<circle class="mpin__dot" r="3.9"></circle>';
    return '<title>' + esc(cafe.name + ' · ' + placeOf(cafe)) + '</title>' +
      '<g class="mpin' + (on ? ' is-on' : '') + '" data-map-cafe="' + esc(cafe.id) + '" ' +
      'transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" role="button" tabindex="0" ' +
      'aria-label="' + esc(label) + '">' +
      '<circle class="mpin__hit" r="6.5" pointer-events="all"></circle>' +
      '<circle class="mpin__halo" r="7" pointer-events="none"></circle>' +
      '<circle class="mpin__ring" r="10" pointer-events="none"></circle>' +
      shape +
    '</g>';
  }

  // 같은 동네 카페가 겹치지 않도록 권역 기준점 둘레에 흩고, 그래도 겹치면 서로 밀어냅니다
  function spreadPins(points, minDist) {
    for (var pass = 0; pass < 80; pass += 1) {
      var moved = false;
      for (var i = 0; i < points.length; i += 1) {
        for (var j = i + 1; j < points.length; j += 1) {
          var a = points[i];
          var b = points[j];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.01;
          if (d < minDist) {
            var push = (minDist - d) / 2;
            dx /= d;
            dy /= d;
            a.x -= dx * push;
            a.y -= dy * push;
            b.x += dx * push;
            b.y += dy * push;
            moved = true;
          }
        }
      }
      points.forEach(function (p) {
        p.x = Math.min(391, Math.max(9, p.x));
        p.y = Math.min(526, Math.max(9, p.y));
      });
      if (!moved) break;
    }
    return points;
  }

  function mapPinsMarkup(list) {
    var groups = {};
    list.forEach(function (cafe) {
      var key = cafe.area + '|' + cafe.region;
      if (!groups[key]) groups[key] = [];
      groups[key].push(cafe);
    });
    var points = [];
    Object.keys(groups).forEach(function (key) {
      var group = groups[key];
      var anchor = MAP_ANCHORS[group[0].region] || [200, 250];
      var n = group.length;
      var radius = n > 1 ? Math.min(13, 4 + n * 2) : 0;
      group.forEach(function (cafe, i) {
        var angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        points.push({
          cafe: cafe,
          x: anchor[0] + (n > 1 ? Math.cos(angle) * radius : 0),
          y: anchor[1] + (n > 1 ? Math.sin(angle) * radius : 0)
        });
      });
    });

    spreadPins(points, 9.6);
    return points.map(function (p) { return mapPinMarkup(p.cafe, p.x, p.y); }).join('');
  }

  function mapSVGHTML(list) {
    var areas = MAP_AREAS.map(function (a, i) {
      var on = state.area === a.key;
      return '<path class="marea marea--' + (i % 8) + (on ? ' is-on' : '') + '" d="' + a.d + '" ' +
        'data-map-area="' + esc(a.key) + '" role="button" tabindex="0" ' +
        'aria-label="' + esc(a.key + ' 권역만 보기') + '"></path>';
    }).join('');
    var labels = MAP_AREAS.map(function (a) {
      return '<text class="mlabel" x="' + a.label[0] + '" y="' + a.label[1] + '" text-anchor="middle">' + esc(a.key) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 400 535" role="group" aria-label="전국 카페 지도">' +
      '<title>카페모아 지도 — 권역을 눌러 좁히고 핀을 눌러 카페를 확인하세요</title>' +
      areas + mapPinsMarkup(list) + labels + '</svg>';
  }

  function mapPreviewHTML() {
    var cafe = state.mapCafeId ? findCafe(state.mapCafeId) : null;
    var loggedIn = !!state.session;

    if (!cafe) {
      if (!mapCafeList().length) {
        return '<div class="mapcard mapcard--hint">' +
          '<strong>조건에 맞는 카페가 없습니다</strong>' +
          '<p>' + (state.mapFav ? '찜한 카페 중에 이 조건에 맞는 곳이 없어요. 위쪽 필터를 조금 풀어 보세요.' : '위쪽 검색어·지역·가격대·분위기 필터를 조금 풀어 보세요.') + '</p>' +
        '</div>';
      }
      if (state.mapFav) {
        return '<div class="mapcard mapcard--hint">' +
          '<strong>' + (loggedIn ? '찜한 카페가 아직 없습니다' : '찜한 카페는 로그인하면 모아 볼 수 있어요') + '</strong>' +
          '<p>' + (loggedIn
            ? '카페 카드나 상세 화면의 하트를 누르면 이 지도에 하트 핀으로 모입니다.'
            : '로그인하고 카페를 찜하면 지도에서 하트 핀만 모아 볼 수 있습니다.') + '</p>' +
          (loggedIn ? '' : '<button class="btn btn--solid btn--sm" type="button" data-auth-open="1">로그인하기</button>') +
        '</div>';
      }
      return '<div class="mapcard mapcard--hint">' +
        '<strong>지도에서 카페를 골라 보세요</strong>' +
        '<p>핀을 누르면 사진·지역·별점과 함께 카페 카드가 여기에 열립니다. 권역을 누르면 그 권역만 볼 수 있어요.</p>' +
      '</div>';
    }

    var s = statsOf(cafe.id);
    var favOn = isFavorite(cafe.id);
    return '<article class="mapcard">' +
      '<div class="mapcard__media">' +
        '<img src="' + esc(cafe.img) + '" alt="' + esc(cafe.name) + ' 매장 사진" width="640" height="480" decoding="async">' +
        '<span class="mapcard__region">' + esc(cafe.region) + '</span>' +
      '</div>' +
      '<div class="mapcard__body">' +
        '<h3 class="mapcard__name">' + esc(cafe.name) + '</h3>' +
        '<p class="mapcard__rate">' + ratingHTML(s.avg) + '<span>리뷰 ' + s.count + '개</span></p>' +
        '<p class="mapcard__oneline">' + esc(cafe.oneline) + '</p>' +
        '<p class="mapcard__oneline">' + esc(placeOf(cafe)) + ' · ' + esc(cafe.priceLabel || '아메리카노') + ' ' + won(cafe.price) + '</p>' +
        '<div class="mapcard__actions">' +
          '<button class="fav' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '" aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>' +
          '<button class="btn btn--solid btn--sm" type="button" data-open-cafe="' + esc(cafe.id) + '">상세 보기</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderMap() {
    var view = $('#mapView');
    if (!view) return;
    if (state.mapFav && !state.session) state.mapFav = false;

    var list = mapCafeList();
    if (state.mapCafeId && !list.some(function (c) { return c.id === state.mapCafeId; })) {
      state.mapCafeId = '';
    }

    var canvas = $('#mapCanvas');
    if (canvas) canvas.innerHTML = mapSVGHTML(list);

    $$('[data-map-fav]').forEach(function (btn) {
      var on = (btn.getAttribute('data-map-fav') === 'fav') === state.mapFav;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on);
    });

    var hint = $('#mapHint');
    if (hint) {
      hint.textContent = state.mapFav
        ? '찜한 카페 ' + list.length + '곳을 하트 핀으로 모았습니다. 핀을 누르면 카페 카드가 열립니다.'
        : '지도에 ' + list.length + '곳을 표시했습니다. 권역을 누르면 그 권역만 보이고, 핀을 누르면 카페 카드가 열립니다.';
    }

    var side = $('#mapPreview');
    if (side) side.innerHTML = mapPreviewHTML();
  }

  function setFindMode(mode) {
    state.findMode = mode === 'map' ? 'map' : 'list';
    $$('[data-find-mode]').forEach(function (btn) {
      var on = btn.getAttribute('data-find-mode') === state.findMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on);
    });
    var grid = $('#cafeGrid');
    if (grid) grid.hidden = state.findMode === 'map';
    var view = $('#mapView');
    if (view) view.hidden = state.findMode !== 'map';
    var empty = $('#emptyState');
    if (empty && state.findMode === 'map') empty.hidden = true;
    if (state.findMode === 'map') renderMap();
    else renderGrid();
  }

  function setMapFav(on) {
    if (on && !state.session) {
      openAuthModal('찜한 카페만 보려면 로그인이 필요합니다', '로그인하고 카페를 찜하면 지도에서 하트 핀으로 모아 볼 수 있습니다.');
      return;
    }
    state.mapFav = !!on;
    state.mapCafeId = '';
    renderMap();
  }

  /* ==========================================================
     8-3. 사진으로 카페 찾기 — 이미지 특징 벡터 비교
     - 업로드한 사진을 64×64 캔버스에 그린 뒤 8×8 RGB 평균 그리드와
       HSV 히스토그램을 뽑아, 미리 계산해 둔 CAFE_IMG_SIGS(46곳 + 추가 방문 사진)와
       코사인 · 히스토그램 교집합으로 비교합니다.
     - 특징 벡터를 미리 넣어 두어 46장을 다시 그리지 않고, file:// 로 열어도
       canvas 오염(tainted) 없이 바로 비교됩니다.
     - 계산 순서는 tools/build-img-sigs.py 와 같습니다.
     ========================================================== */

  var SIG_SAMPLE = 64;   // 먼저 64×64 로 늘려 줄이기 (면적 평균)
  var SIG_GRID = 8;      // 8×8 블록 평균
  var HUE_BINS = 24;
  var SAT_BINS = 8;
  var VAL_BINS = 8;
  var PHOTO_TOP_N = 6;   // 결과로 보여 줄 카페 수

  // 사진이 없는 평가자도 클릭 한 번으로 체험할 수 있는 샘플 (사이트 대표 사진 사용)
  var PHOTO_SAMPLES = [
    { id: 'c51', label: '미뉴브' },
    { id: 'c7', label: '어니언 성수' },
    { id: 'c50', label: '토끼풀하우스' }
  ];

  function photoPage() { return $('#view-find .page'); }

  // 이미지 → 특징 벡터 { g, h, s, v }
  function sigFromImage(img) {
    var canvas = document.createElement('canvas');
    canvas.width = SIG_SAMPLE;
    canvas.height = SIG_SAMPLE;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, SIG_SAMPLE, SIG_SAMPLE);

    var data;
    try {
      data = ctx.getImageData(0, 0, SIG_SAMPLE, SIG_SAMPLE).data;
    } catch (err) {
      return null; // 다른 출처 이미지로 canvas 가 오염된 경우
    }

    var per = SIG_SAMPLE / SIG_GRID;
    var cells = SIG_GRID * SIG_GRID;
    var sums = [];
    for (var i = 0; i < cells * 3; i += 1) sums[i] = 0;
    var hh = [];
    for (i = 0; i < HUE_BINS; i += 1) hh[i] = 0;
    var sh = [];
    for (i = 0; i < SAT_BINS; i += 1) sh[i] = 0;
    var vh = [];
    for (i = 0; i < VAL_BINS; i += 1) vh[i] = 0;

    for (var y = 0; y < SIG_SAMPLE; y += 1) {
      var by = Math.floor(y / per);
      for (var x = 0; x < SIG_SAMPLE; x += 1) {
        var p = (y * SIG_SAMPLE + x) * 4;
        var r = data[p];
        var g = data[p + 1];
        var b = data[p + 2];
        var base = (by * SIG_GRID + Math.floor(x / per)) * 3;
        sums[base] += r;
        sums[base + 1] += g;
        sums[base + 2] += b;

        var rn = r / 255;
        var gn = g / 255;
        var bn = b / 255;
        var mx = Math.max(rn, gn, bn);
        var mn = Math.min(rn, gn, bn);
        var d = mx - mn;
        var sat = mx > 0 ? d / mx : 0;
        var hue = 0;
        if (d > 1e-6) {
          if (mx === rn) hue = 60 * (((gn - bn) / d) % 6);
          else if (mx === gn) hue = 60 * ((bn - rn) / d + 2);
          else hue = 60 * ((rn - gn) / d + 4);
          if (hue < 0) hue += 360;
        }
        // 색조는 채도·명도가 살아 있는 픽셀만, 채도×명도로 가중
        if (sat > 0.12 && mx > 0.08) {
          hh[Math.min(HUE_BINS - 1, Math.floor(hue / (360 / HUE_BINS)))] += sat * mx;
        }
        sh[Math.min(SAT_BINS - 1, Math.floor(sat * SAT_BINS))] += 1;
        vh[Math.min(VAL_BINS - 1, Math.floor(mx * VAL_BINS))] += 1;
      }
    }

    var area = per * per;
    var grid = [];
    for (i = 0; i < cells * 3; i += 1) {
      grid.push(Math.max(0, Math.min(255, Math.round(sums[i] / area))));
    }

    function to255(hist) {
      var total = 0;
      var k;
      for (k = 0; k < hist.length; k += 1) total += hist[k];
      var out = [];
      for (k = 0; k < hist.length; k += 1) out.push(total > 0 ? Math.round((hist[k] / total) * 255) : 0);
      return out;
    }

    return { g: grid, h: to255(hh), s: to255(sh), v: to255(vh) };
  }

  function cosineOf(a, b) {
    var dot = 0;
    var na = 0;
    var nb = 0;
    for (var i = 0; i < a.length; i += 1) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (!na || !nb) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  // 히스토그램 교집합 (0~255로 스케일된 두 히스토그램 → 0~1)
  function histIntersection(a, b) {
    var sum = 0;
    for (var i = 0; i < a.length; i += 1) sum += Math.min(a[i], b[i]);
    return sum / 255;
  }

  function scoreSignatures(a, b) {
    if (!a || !b) return 0;
    return 0.55 * cosineOf(a.g, b.g) +
      0.20 * histIntersection(a.h, b.h) +
      0.12 * histIntersection(a.s, b.s) +
      0.13 * histIntersection(a.v, b.v);
  }

  // 0.5 미만은 '닮은 점이 거의 없는' 구간으로 보고 0~100%로 환산
  function similarityPercent(score) {
    var pct = Math.round(((score - 0.5) / 0.5) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  function similarCafes(sig) {
    var out = [];
    CAFES.forEach(function (cafe) {
      var list = CAFE_IMG_SIGS[cafe.id] || [];
      var best = -1;
      list.forEach(function (s) {
        var score = scoreSignatures(sig, s);
        if (score > best) best = score;
      });
      if (best >= 0) out.push({ cafe: cafe, score: best, percent: similarityPercent(best) });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  function photoSigTotal() {
    var n = 0;
    Object.keys(CAFE_IMG_SIGS).forEach(function (id) { n += CAFE_IMG_SIGS[id].length; });
    return n;
  }

  function photoMatchHTML(match, index) {
    var cafe = match.cafe;
    var s = statsOf(cafe.id);
    var favOn = isFavorite(cafe.id);
    var best = index === 0;
    return '<li class="pmatch__item' + (best ? ' is-best' : '') + '">' +
      '<button class="pmatch__open" type="button" data-open-cafe="' + esc(cafe.id) + '" aria-label="' + esc(cafe.name) + ' 상세 보기 (유사도 ' + match.percent + '%)">' +
        '<span class="pmatch__media">' +
          '<img src="' + esc(cafe.img) + '" alt="' + esc(cafe.name) + ' 대표 사진" width="320" height="240" loading="lazy" decoding="async">' +
          '<span class="pmatch__pct"><b>' + match.percent + '</b>%<em>유사</em></span>' +
          (best ? '<span class="pmatch__ribbon">가장 비슷해요</span>' : '') +
        '</span>' +
        '<span class="pmatch__body">' +
          '<span class="pmatch__rank">' + (index + 1) + '위</span>' +
          '<span class="pmatch__name">' + esc(cafe.name) + '</span>' +
          '<span class="pmatch__meta">' + esc(placeOf(cafe)) + ' · ' + esc(cafe.priceLabel || '아메리카노') + ' ' + won(cafe.price) + '</span>' +
          '<span class="pmatch__one">' + esc(cafe.oneline) + '</span>' +
          '<span class="pmatch__foot">' + ratingHTML(s.avg) + '<span class="pmatch__reviews">리뷰 ' + s.count + '개</span></span>' +
        '</span>' +
      '</button>' +
      '<button class="fav pmatch__fav' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '" aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>' +
    '</li>';
  }

  function renderPhotoFind() {
    var ps = state.photoSearch;
    var panel = $('#photoFind');
    if (!panel) return;
    var thumb = $('#photoQueryImg');
    if (thumb) {
      thumb.src = ps.url;
      thumb.alt = ps.label + ' 미리보기';
    }
    var cap = $('#photoQueryCap');
    if (cap) cap.textContent = ps.label;
    var n = $('#photoFindN');
    if (n) n.textContent = ps.matches.length + '곳';
    var list = $('#photoMatchList');
    if (list) list.innerHTML = ps.matches.map(photoMatchHTML).join('');
    var note = $('#photoFindNote');
    if (note) {
      note.textContent = '올린 사진 1장을 카페 대표 사진 ' + photoSigTotal() + '장(46곳 · 일부 카페는 방문 사진 포함)과 비교했습니다. ' +
        '유사도는 8×8 색·구도 그리드와 HSV 색 분포를 비교해 0~100%로 환산한 지수로, 같은 사진이면 100%에 가깝습니다.';
    }
  }

  function runPhotoSearch(sig, opts) {
    if (!sig) return;
    var options = opts || {};
    state.photoSearch = {
      active: true,
      url: options.url || '',
      label: options.label || '올린 사진',
      sample: !!options.sample,
      matches: similarCafes(sig).slice(0, PHOTO_TOP_N)
    };

    var page = photoPage();
    if (page) page.classList.add('is-photofind');
    var panel = $('#photoFind');
    renderPhotoFind();
    if (panel) {
      panel.hidden = false;
      if (options.scroll !== false) {
        setTimeout(function () { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
      }
    }
    var btn = $('#photoFindClose');
    if (btn) btn.focus({ preventScroll: true });
  }

  function closePhotoFind() {
    state.photoSearch = { active: false, url: '', label: '', sample: false, matches: [] };
    var panel = $('#photoFind');
    if (panel) panel.hidden = true;
    var page = photoPage();
    if (page) page.classList.remove('is-photofind');
    var input = $('#photoSearchInput');
    if (input) input.value = '';
    var grid = $('#cafeGrid');
    if (grid) grid.hidden = state.findMode === 'map';
    var go = $('#photoSearchBtn');
    if (go) go.focus({ preventScroll: true });
  }

  function runPhotoSample(cafeId) {
    var cafe = findCafe(cafeId);
    var sigs = CAFE_IMG_SIGS[cafeId];
    if (!cafe || !sigs || !sigs.length) return;
    // 샘플은 미리 계산한 벡터를 그대로 질의로 씁니다 (다시 그리지 않아 file:// 에서도 안전)
    runPhotoSearch(sigs[0], { url: cafe.img, label: '샘플 사진 · ' + cafe.name, sample: true });
  }

  function readPhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast('이미지 파일만 올릴 수 있습니다 (JPG · PNG 등)');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast('20MB 이하 사진을 올려 주세요');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var url = String(reader.result || '');
      if (!url) { toast('사진을 읽지 못했습니다'); return; }
      var img = new Image();
      img.onload = function () {
        var sig = sigFromImage(img);
        if (!sig) {
          toast('이 사진은 브라우저에서 분석하지 못했어요. JPG·PNG 사진으로 다시 시도해 주세요');
          return;
        }
        runPhotoSearch(sig, { url: url, label: file.name || '올린 사진' });
      };
      img.onerror = function () {
        toast('사진을 열지 못했어요. JPG·PNG 사진으로 다시 시도해 주세요');
      };
      img.src = url;
    };
    reader.onerror = function () { toast('사진을 읽지 못했습니다'); };
    reader.readAsDataURL(file);
  }

  /* ==========================================================
     9. 카페 상세 · 리뷰
     ========================================================== */

  /* 사진 출처 — assets/photo-sources.txt 와 같은 내용을 화면에서도 보여 줍니다.
     직접 촬영(visit-*.jpg) 카페는 '직접 촬영', 외부 사진은 출처 이름과 원본 주소를 함께 적습니다. */
  function photoSourceOf(cafe) {
    if (!cafe || !cafe.img) return null;
    return PHOTO_SOURCES[String(cafe.img).split('/').pop()] || null;
  }

  function hostOf(url) {
    return String(url).replace(/^https?:\/\//, '').split('/')[0];
  }

  function photoCreditHTML(cafe) {
    var src = photoSourceOf(cafe);
    if (!src) {
      return '<p class="detail__credit">' +
        '<span class="detail__credit-label">사진 출처:</span>' +
        '<span class="detail__credit-self">직접 촬영</span>' +
        '</p>';
    }
    var links = '<a class="detail__credit-link" href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' +
      esc(src.site + ' (' + src.place + ')') +
      '<span class="detail__credit-host">' + esc(hostOf(src.url)) + '</span></a>';
    if (src.url2) {
      links += '<a class="detail__credit-link" href="' + esc(src.url2) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="detail__credit-host">' + esc(hostOf(src.url2)) + '</span></a>';
    }
    return '<p class="detail__credit">' +
      '<span class="detail__credit-label">사진 출처:</span>' + links +
      '</p>';
  }

  // 푸터 '사진 출처 보기' — 46곳 전체 출처(직접 촬영 12곳 + 외부 출처 34곳)를 모달로 보여 줍니다
  function openPhotoSources() {
    var direct = [];
    var external = [];
    CAFES.forEach(function (cafe) {
      var src = photoSourceOf(cafe);
      if (src) external.push({ cafe: cafe, src: src });
      else direct.push(cafe);
    });

    var directHTML = direct.map(function (cafe) {
      return '<li class="srclist__row">' +
        '<span class="srclist__name">' + esc(cafe.name) +
          '<span class="srclist__tag">직접 촬영</span>' +
        '</span>' +
        '<span class="srclist__meta">' + esc(placeOf(cafe)) + '</span>' +
        '</li>';
    }).join('');

    var externalHTML = external.map(function (item) {
      var src = item.src;
      return '<li class="srclist__row">' +
        '<span class="srclist__name">' + esc(item.cafe.name) +
          '<span class="srclist__site">' + esc(src.site) + '</span>' +
        '</span>' +
        '<span class="srclist__meta">' + esc(placeOf(item.cafe)) + ' · ' + esc(src.place) + '</span>' +
        '<a class="srclist__url" href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' + esc(src.url) + '</a>' +
        (src.url2
          ? '<a class="srclist__url" href="' + esc(src.url2) + '" target="_blank" rel="noopener noreferrer">' + esc(src.url2) + '</a>'
          : '') +
        '</li>';
    }).join('');

    var total = direct.length + external.length;
    var menuKeys = Object.keys(MENU_SOURCES);
    var menuHTML = menuKeys.map(function (key) {
      var m = MENU_SOURCES[key];
      return '<li class="srclist__row srclist__row--menu">' +
        '<span class="srclist__name">' + esc(m.label) +
          '<span class="srclist__site">위키미디어 공용</span>' +
        '</span>' +
        '<span class="srclist__meta">' + esc(m.file) + ' · ' + esc(m.license) + (m.artist ? ' · ' + esc(m.artist) : '') + '</span>' +
        '<a class="srclist__url" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer">' + esc(m.url) + '</a>' +
        '</li>';
    }).join('');
    var html = '<div class="srclist">' +
      '<p class="srclist__lead">카페 ' + total + '곳의 대표 사진과 메뉴 사진 ' + menuKeys.length + '장의 출처입니다. 직접 방문해 찍은 사진 ' + direct.length +
        '곳과 카카오맵·블로그 등에 공개된 외부 사진 ' + external.length + '곳, 메뉴 사진 ' + menuKeys.length + '장으로 이루어져 있습니다. 외부 사진은 원본 주소를 눌러 확인할 수 있습니다.</p>' +
      '<section class="srclist__group">' +
        '<div class="srclist__grouphead">' +
          '<h3 class="srclist__grouptitle">직접 촬영</h3>' +
          '<span class="srclist__groupn">' + direct.length + '곳</span>' +
        '</div>' +
        '<p class="srclist__groupnote">운영자가 직접 방문해 찍은 사진입니다. 직접 촬영 콘텐츠의 저작권은 운영자에게 있습니다.</p>' +
        '<ul class="srclist__ul">' + directHTML + '</ul>' +
      '</section>' +
      '<section class="srclist__group">' +
        '<div class="srclist__grouphead">' +
          '<h3 class="srclist__grouptitle">외부 출처</h3>' +
          '<span class="srclist__groupn">' + external.length + '곳</span>' +
        '</div>' +
        '<p class="srclist__groupnote">카카오맵 매장 사진과 방문 후기 블로그 사진을 과제용으로 인용했습니다. 원본 주소는 2026년 12월 11일 기준입니다.</p>' +
        '<ul class="srclist__ul">' + externalHTML + '</ul>' +
      '</section>' +
      '<section class="srclist__group">' +
        '<div class="srclist__grouphead">' +
          '<h3 class="srclist__grouptitle">메뉴 사진</h3>' +
          '<span class="srclist__groupn">' + menuKeys.length + '장</span>' +
        '</div>' +
        '<p class="srclist__groupnote">카페 상세의 메뉴 사진으로 쓰는 공용 사진 7장입니다. 위키미디어 공용의 자유 이용 라이선스(CC0 · CC BY · CC BY-SA) 사진을 640×640으로 줄여 사용했고, 아래에 파일명과 라이선스, 원본 주소를 적었습니다.</p>' +
        '<ul class="srclist__ul">' + menuHTML + '</ul>' +
      '</section>' +
    '</div>';

    openModal('사진 출처 전체 보기 (' + total + '곳)', html);
    $('#modal').classList.add('modal--sources');
  }

  /* 카페 소개 사진 갤러리 — cafe.photos[0]이 대표 사진이고, 나머지는 상세 상단에서 넘겨 봅니다.
     사진이 1장뿐인 카페는 예전처럼 대표 사진 한 장만 보여 줍니다. */
  var gallery = { cafeId: '', index: 0, photos: [] };

  function cafePhotos(cafe) {
    var list = (cafe && cafe.photos && cafe.photos.length) ? cafe.photos.slice() : [];
    if (cafe && cafe.img && list.indexOf(cafe.img) === -1) list.unshift(cafe.img);
    return list;
  }

  function chevronIcon(dir) {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="' + (dir === 'prev' ? 'M14.5 5 7.5 12l7 7' : 'M9.5 5l7 7-7 7') + '"/></svg>';
  }

  function detailHeroHTML(cafe, photos, favOn) {
    var n = photos.length;
    var region = '<span class="detail__region">' + esc(placeOf(cafe)) + '</span>';
    var fav = '<button class="fav fav--lg' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '"' +
      ' aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>';

    if (n < 2) {
      return '<div class="detail__hero">' +
        '<img src="' + esc(photos[0] || cafe.img) + '" alt="' + esc(cafe.name) + ' 매장 사진" width="900" height="500">' +
        region + fav +
      '</div>';
    }

    var cur = photos[gallery.index] || photos[0];
    var curCap = cafe.name + ' 소개 사진 ' + (gallery.index + 1) + ' / ' + n;

    var thumbs = photos.map(function (pic, i) {
      var on = i === gallery.index;
      return '<button class="detail__thumb' + (on ? ' is-on' : '') + '" type="button" data-gal-to="' + i + '"' +
        ' aria-label="' + esc(cafe.name) + ' 소개 사진 ' + (i + 1) + ' 보기"' +
        (on ? ' aria-current="true"' : '') + '>' +
        '<img src="' + esc(pic) + '" alt="" width="116" height="92" loading="lazy" decoding="async">' +
      '</button>';
    }).join('');

    return '<div class="detail__gallery" id="detailGallery" data-count="' + n + '">' +
      '<div class="detail__hero">' +
        '<button class="detail__slide" type="button" id="detailPhoto" data-lightbox="' + esc(cur) + '" data-lightbox-cap="' + esc(curCap) + '"' +
          ' aria-label="' + esc(cafe.name) + ' 소개 사진 ' + (gallery.index + 1) + ' 크게 보기">' +
          '<img id="detailPhotoImg" src="' + esc(cur) + '" alt="' + esc(curCap) + '" width="900" height="500">' +
        '</button>' +
        region + fav +
        '<button class="detail__nav detail__nav--prev" type="button" data-gal-prev="1" aria-label="이전 사진">' + chevronIcon('prev') + '</button>' +
        '<button class="detail__nav detail__nav--next" type="button" data-gal-next="1" aria-label="다음 사진">' + chevronIcon('next') + '</button>' +
        '<span class="detail__gcount" id="detailCount" aria-live="polite"><b>' + (gallery.index + 1) + '</b> / ' + n + '</span>' +
      '</div>' +
      '<div class="detail__thumbs" aria-label="' + esc(cafe.name) + ' 소개 사진 고르기">' + thumbs + '</div>' +
    '</div>';
  }

  /* 갤러리 이동 — 화살표·썸네일·키보드 좌우 키로 넘기고, 처음·끝에서는 이어서 돕니다 */
  function galleryGo(index) {
    var root = $('#detailGallery');
    if (!root) return;
    var n = Number(root.getAttribute('data-count')) || 0;
    if (n < 2) return;
    index = ((index % n) + n) % n;
    gallery.index = index;

    var cafe = findCafe(gallery.cafeId);
    var pics = (gallery.photos && gallery.photos.length) ? gallery.photos : [];
    var pic = pics[index];
    if (!cafe || !pic) return;

    var cap = cafe.name + ' 소개 사진 ' + (index + 1) + ' / ' + n;
    var img = $('#detailPhotoImg');
    if (img) {
      img.src = pic;
      img.alt = cap;
      // 캐시된 사진이어도 바뀐 것이 보이도록 짧게 페이드합니다
      img.classList.remove('is-fadein');
      void img.offsetWidth;
      img.classList.add('is-fadein');
    }
    var btn = $('#detailPhoto');
    if (btn) {
      btn.setAttribute('data-lightbox', pic);
      btn.setAttribute('data-lightbox-cap', cap);
      btn.setAttribute('aria-label', cafe.name + ' 소개 사진 ' + (index + 1) + ' 크게 보기');
    }

    var count = $('#detailCount');
    if (count) count.innerHTML = '<b>' + (index + 1) + '</b> / ' + n;

    var strip = $('.detail__thumbs', root);
    $$('.detail__thumb', root).forEach(function (b) {
      var on = Number(b.getAttribute('data-gal-to')) === index;
      b.classList.toggle('is-on', on);
      if (on) {
        b.setAttribute('aria-current', 'true');
        // 썸네일 줄만 옆으로 밀어 줍니다 (모달 본문이 스크롤되어 사진이 가려지지 않도록)
        if (strip) {
          var br = b.getBoundingClientRect();
          var sr = strip.getBoundingClientRect();
          var left = br.left - sr.left + strip.scrollLeft;
          var right = left + br.width;
          if (left < strip.scrollLeft) strip.scrollLeft = Math.max(0, left - 8);
          else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth + 8;
        }
      } else b.removeAttribute('aria-current');
    });
  }

  function openCafeDetail(cafeId) {
    if (!findCafe(cafeId)) return;
    state.modal.type = 'cafe';
    state.modal.cafeId = cafeId;
    state.reviewDraft = { rating: 0, purpose: '', error: '', text: '', photo: '' };
    renderCafeDetail(cafeId, false);
  }

  function renderCafeDetail(cafeId, keepOpen) {
    var cafe = findCafe(cafeId);
    if (!cafe) return;
    var s = statsOf(cafe.id);
    var favOn = isFavorite(cafe.id);

    // 소개 사진 — 카페를 바꾸면 첫 장부터, 같은 카페를 다시 그리면 보던 사진을 그대로 유지합니다
    var photos = cafePhotos(cafe);
    if (gallery.cafeId !== cafe.id) { gallery.cafeId = cafe.id; gallery.index = 0; }
    if (gallery.index >= photos.length) gallery.index = 0;
    gallery.photos = photos;

    var menuHTML = totalMenu(cafe).map(function (m, i) {
      var pic = MENU_PHOTOS[m.photo] || MENU_PHOTOS.americano;
      return '<li class="menu__row">' +
        '<button class="menu__thumb" type="button" data-lightbox="' + esc(pic) + '" data-lightbox-cap="' + esc(cafe.name + ' · ' + m.name) + '" aria-label="' + esc(m.name) + ' 사진 크게 보기">' +
          '<img src="' + esc(pic) + '" alt="' + esc(m.name) + ' 사진" width="120" height="120" loading="lazy" decoding="async">' +
        '</button>' +
        '<span class="menu__name">' + esc(m.name) + (i === 0 ? '<em class="menu__badge">대표</em>' : '') + '</span>' +
        '<span class="menu__price">' + won(m.price) + '</span>' +
        '</li>';
    }).join('');

    var amenityHTML = AMENITIES.map(function (a) {
      var on = !!cafe.amenities[a.key];
      return '<li class="amenity' + (on ? ' is-on' : '') + '"><span class="amenity__dot" aria-hidden="true"></span>' + esc(a.label) + '</li>';
    }).join('');

    var tagHTML = cafe.tags.map(function (t) {
      return '<button class="tag tag--link" type="button" data-hashtag="' + esc(tagLabel(t)) + '">#' + esc(tagLabel(t)) + '</button>';
    }).join('');
    var tasteHTML = cafe.moods.map(function (k) {
      var o = moodOf(k);
      if (!o) return '';
      var word = o.label.split('·')[0].split(' ')[0];
      return '<button class="tag tag--lav tag--link" type="button" data-hashtag="' + esc(tagLabel(word)) + '">' + esc(o.label) + '</button>';
    }).join('');

    var reviewsHTML = s.list.length
      ? s.list.map(function (r) {
          var mine = state.session && r.userId === state.session.id;
          return '<article class="rv">' +
            '<div class="rv__head">' +
              '<span class="rv__who">' + esc(r.nick) + (mine ? '<em class="rv__mine">내 리뷰</em>' : '') + '</span>' +
              (r.purpose ? '<span class="rv__purpose">' + esc(r.purpose) + '</span>' : '') +
              '<span class="rv__stars">' + starsHTML(r.rating) + '<b>' + r.rating.toFixed(1) + '</b></span>' +
              '<span class="rv__date">' + esc(formatDate(r.createdAt)) + '</span>' +
            '</div>' +
            '<p class="rv__text">' + linkifyHashtags(r.text) + '</p>' +
            (r.photo
              ? '<button class="rv__photo" type="button" data-lightbox="' + esc(r.photo) + '" data-lightbox-cap="' + esc(cafe.name + ' · ' + r.nick + '님의 사진 리뷰') + '" aria-label="사진 리뷰 크게 보기">' +
                  '<img src="' + esc(r.photo) + '" alt="' + esc(cafe.name) + ' 사진 리뷰" width="320" height="320" loading="lazy" decoding="async">' +
                '</button>'
              : '') +
          '</article>';
        }).join('')
      : '<p class="muted-note">아직 리뷰가 없습니다. 첫 리뷰를 남겨 보세요.</p>';

    var draft = state.reviewDraft;
    var starBtns = '';
    for (var i = 1; i <= 5; i += 1) {
      starBtns += '<button class="star' + (draft.rating >= i ? ' is-on' : '') + '" type="button" data-star="' + i + '" ' +
        'aria-label="별점 ' + i + '점" aria-pressed="' + (draft.rating >= i) + '">★</button>';
    }
    var purposeChips = REVIEW_PURPOSES.map(function (p) {
      var on = draft.purpose === p;
      return '<button class="chip chip--sm' + (on ? ' is-active' : '') + '" type="button" data-review-purpose="' + esc(p) + '" aria-pressed="' + on + '">' + esc(p) + '</button>';
    }).join('');

    // 사진 리뷰 — 카페 사진과 메뉴 사진 중에서 고르거나 내 사진을 첨부할 수 있습니다
    var presetList = [cafe.img];
    totalMenu(cafe).forEach(function (m) {
      var pic = MENU_PHOTOS[m.photo];
      if (pic && presetList.indexOf(pic) === -1 && presetList.length < 5) presetList.push(pic);
    });
    var presetHTML = presetList.map(function (pic, i) {
      var on = draft.photo === pic;
      return '<button class="photopick' + (on ? ' is-on' : '') + '" type="button" data-review-photo="' + esc(pic) + '" aria-pressed="' + on + '" aria-label="리뷰 사진 선택 ' + (i + 1) + '">' +
        '<img src="' + esc(pic) + '" alt="" width="80" height="80" loading="lazy" decoding="async">' +
        '</button>';
    }).join('');

    var reviewFormHTML = state.session
      ? '<form class="rvform" id="reviewForm" novalidate>' +
          '<p class="rvform__title">' + esc(state.session.nick) + '님의 리뷰</p>' +
          '<div class="rvform__stars">' + starBtns +
            '<span class="rvform__starval">' + (draft.rating ? draft.rating + '.0점' : '별점 선택') + '</span>' +
          '</div>' +
          '<div class="rvform__row"><span class="rvform__label">방문 목적</span><div class="chips">' + purposeChips + '</div></div>' +
          '<div class="rvform__photo">' +
            '<div class="rvform__photo-head">' +
              '<span class="rvform__label">사진 <em class="rvform__opt">선택</em></span>' +
              '<button class="link rvform__photo-clear" type="button" data-review-photo-clear="1"' + (draft.photo ? '' : ' hidden') + '>사진 빼기</button>' +
            '</div>' +
            '<div class="rvform__photo-pick">' + presetHTML +
              '<label class="photopick photopick--add" for="reviewPhotoInput">' +
                '<span aria-hidden="true">+</span><em>내 사진</em>' +
              '</label>' +
            '</div>' +
            '<input class="sr-only" id="reviewPhotoInput" type="file" accept="image/*">' +
            '<div class="rvform__photo-preview"' + (draft.photo ? '' : ' hidden') + '>' +
              '<img id="reviewPhotoPreview" src="' + esc(draft.photo || '') + '" alt="첨부한 리뷰 사진 미리보기">' +
            '</div>' +
          '</div>' +
          '<label class="sr-only" for="reviewText">리뷰 내용</label>' +
          '<textarea class="textarea" id="reviewText" maxlength="400" placeholder="어떤 점이 좋았는지 남겨 주세요. #해시태그를 넣으면 카페 찾기에서 바로 찾을 수 있어요 (5자 이상)">' + esc(draft.text || '') + '</textarea>' +
          (draft.error ? '<p class="formerror">' + esc(draft.error) + '</p>' : '') +
          '<button class="btn btn--solid btn--block" type="submit">리뷰 등록</button>' +
        '</form>'
      : '<div class="rvform rvform--guest">' +
          '<p class="rvform__title">리뷰를 남겨 보세요</p>' +
          '<p class="muted-note">리뷰를 쓰려면 로그인이 필요합니다.</p>' +
          '<button class="btn btn--line btn--block" type="button" data-auth-open="1">로그인하고 리뷰 쓰기</button>' +
        '</div>';

    var html = '' +
      '<div class="detail">' +
        detailHeroHTML(cafe, photos, favOn) +

        '<div class="detail__body">' +
          photoCreditHTML(cafe) +
          '<div class="detail__head">' +
            '<div class="detail__names">' +
              '<h3 class="detail__name">' + esc(cafe.name) + '</h3>' +
              '<p class="detail__oneline">' + esc(cafe.oneline) + '</p>' +
            '</div>' +
            '<div class="detail__rate">' +
              '<b class="detail__avg">' + (s.avg ? s.avg.toFixed(1) : '–') + '</b>' +
              '<div class="detail__rate-meta">' + starsHTML(s.avg) + '<span>리뷰 ' + s.count + '개</span></div>' +
            '</div>' +
          '</div>' +

          '<dl class="detail__info">' +
            '<div><dt>위치</dt><dd>' + esc(cafe.addr) + '</dd></div>' +
            '<div><dt>영업시간</dt><dd>' + esc(cafe.hours) + '</dd></div>' +
            '<div><dt>' + esc(cafe.priceLabel || '아메리카노') + '</dt><dd>' + won(cafe.price) + '</dd></div>' +
            '<div><dt>찜</dt><dd>' + favoriteCountOf(cafe.id).toLocaleString('ko-KR') + '명</dd></div>' +
          '</dl>' +

          '<p class="detail__desc">' + esc(cafe.desc) + '</p>' +
          '<div class="tags">' + tagHTML + tasteHTML + '</div>' +

          '<section class="detail__sec">' +
            '<div class="detail__sec-head"><h4 class="detail__sec-title">메뉴</h4><span class="detail__sec-sub">2026년 12월 확인 기준, 매장 사정에 따라 달라질 수 있어요</span></div>' +
            '<ul class="menu">' + menuHTML + '</ul>' +
          '</section>' +

          '<section class="detail__sec">' +
            '<div class="detail__sec-head"><h4 class="detail__sec-title">편의시설</h4></div>' +
            '<ul class="amenities">' + amenityHTML + '</ul>' +
          '</section>' +

          '<section class="detail__sec">' +
            '<div class="detail__sec-head">' +
              '<h4 class="detail__sec-title">리뷰 <span class="detail__count">' + s.count + '</span></h4>' +
              '<span class="detail__sec-sub">평균 ★ ' + (s.avg ? s.avg.toFixed(1) : '–') + ' / 5</span>' +
            '</div>' +
            '<div class="rvlist">' + reviewsHTML + '</div>' +
            reviewFormHTML +
          '</section>' +
        '</div>' +
      '</div>';

    if (keepOpen && isModalOpen()) {
      $('#modalTitle').textContent = cafe.name;
      $('#modalBody').innerHTML = html;
    } else {
      openModal('카페 상세', html);
    }
    $('#modal').classList.add('modal--detail');
  }

  /* 리뷰 작성 중 화면을 다시 그릴 때 입력한 글을 잃지 않도록 임시 저장합니다 */
  function syncReviewText() {
    var el = $('#reviewText');
    if (el) state.reviewDraft.text = el.value;
  }

  /* 리뷰 사진 — 고른 사진을 버튼 표시·미리보기에 바로 반영합니다(화면 다시 그리지 않음) */
  function applyReviewPhoto(url) {
    state.reviewDraft.photo = url || '';
    var prev = $('#reviewPhotoPreview');
    var wrap = $('.rvform__photo-preview');
    if (prev) prev.src = url || '';
    if (wrap) wrap.hidden = !url;
    $$('[data-review-photo]').forEach(function (b) {
      var on = b.getAttribute('data-review-photo') === url;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on);
    });
    var clear = $('.rvform__photo-clear');
    if (clear) clear.hidden = !url;
  }

  /* 내 사진 첨부 — 긴 변 720px 이하 JPEG로 줄여 저장 공간을 지킵니다 */
  function readReviewPhoto(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('이미지 파일만 첨부할 수 있습니다'); return; }
    resizeImage(file, 720, 0.72, function (dataUrl) {
      if (!dataUrl) { toast('사진을 읽지 못했습니다'); return; }
      applyReviewPhoto(dataUrl);
      toast('리뷰 사진을 첨부했습니다');
    });
  }

  function submitReview() {
    var cafeId = state.modal.cafeId;
    var cafe = findCafe(cafeId);
    if (!cafe) return;
    if (!state.session) {
      openAuthModal('리뷰를 쓰려면 로그인이 필요합니다');
      return;
    }
    var textEl = $('#reviewText');
    var text = textEl ? textEl.value.trim() : (state.reviewDraft.text || '').trim();
    var draft = state.reviewDraft;

    if (!draft.rating) {
      draft.error = '별점을 먼저 골라 주세요.';
      renderCafeDetail(cafeId, true);
      return;
    }
    if (text.length < 5) {
      draft.error = '리뷰는 5자 이상 적어 주세요.';
      draft.text = text;
      renderCafeDetail(cafeId, true);
      var t = $('#reviewText');
      if (t) t.focus();
      return;
    }

    var id = uid('rev');
    store.set('review:' + id, {
      id: id, cafeId: cafeId, userId: state.session.id, nick: state.session.nick,
      rating: draft.rating, purpose: draft.purpose || '', text: text,
      photo: draft.photo || '',
      createdAt: new Date().toISOString()
    });

    state.reviewDraft = { rating: 0, purpose: '', error: '', text: '', photo: '' };
    var newTags = hashtagsIn(text);
    toast(newTags.length ? '리뷰를 등록했습니다 · #' + newTags[0] + ' 태그로도 찾을 수 있어요' : '리뷰를 등록했습니다');
    renderCafeDetail(cafeId, true);
    renderAll();
  }

  /* ==========================================================
     10. 커뮤니티
     ========================================================== */

  function myStoredPosts() {
    var out = [];
    store.keys('post:').forEach(function (key) {
      var p = store.get(key);
      if (p && p.title) out.push(p);
    });
    return out;
  }

  function allPosts() {
    return SEED_POSTS.concat(myStoredPosts());
  }

  function commentsOf(postId) {
    var seed = SEED_COMMENTS.filter(function (c) { return c.postId === postId; });
    var mine = [];
    store.keys('comment:' + postId + ':').forEach(function (key) {
      var c = store.get(key);
      if (c && c.text) mine.push(c);
    });
    return seed.concat(mine);
  }

  function likeCountOf(post) {
    var extra = store.keys('like:' + post.id + ':').filter(function (key) {
      return store.get(key) === true;
    }).length;
    return post.likes + extra;
  }

  function hasLiked(postId) {
    if (!state.session) return false;
    return store.get('like:' + postId + ':' + state.session.id) === true;
  }

  function postCardHTML(post) {
    var comments = commentsOf(post.id);
    var open = state.openComments.indexOf(post.id) !== -1;
    var liked = hasLiked(post.id);
    var isMine = state.session && post.userId === state.session.id;

    var commentHTML = '';
    if (open) {
      commentHTML = '<div class="comments">' +
        (comments.length
          ? comments.map(function (c) {
              return '<div class="comment"><span class="comment__who">' + esc(c.nick) + '</span>' +
                '<span class="comment__text">' + esc(c.text) + '</span></div>';
            }).join('')
          : '<p class="muted-note">첫 댓글을 남겨 보세요.</p>') +
        (state.session
          ? '<form class="comment-form" data-comment-form="' + esc(post.id) + '">' +
              '<label class="sr-only" for="cmt-' + esc(post.id) + '">댓글 입력</label>' +
              '<input class="input" id="cmt-' + esc(post.id) + '" name="comment" maxlength="120" placeholder="댓글을 남겨 보세요" autocomplete="off">' +
              '<button class="btn btn--solid btn--sm" type="submit">등록</button>' +
            '</form>'
          : '<p class="muted-note">댓글을 쓰려면 로그인이 필요합니다.</p>') +
      '</div>';
    }

    return '<article class="post">' +
      '<div class="post__head">' +
        '<span class="post__cat">' + esc(post.cat) + '</span>' +
        '<span class="post__author">' + esc(post.nick) + (isMine ? ' (나)' : '') + '</span>' +
        '<span class="post__date">' + esc(formatRelative(post.createdAt)) + '</span>' +
      '</div>' +
      '<h3 class="post__title">' + linkifyHashtags(post.title) + '</h3>' +
      '<p class="post__body' + (open ? '' : ' is-clamped') + '">' +
        linkifyHashtags(open ? post.body : post.body.replace(/\n+/g, ' ')) +
      '</p>' +
      '<div class="post__actions">' +
        '<button class="act' + (liked ? ' is-on' : '') + '" type="button" data-like="' + esc(post.id) + '" aria-pressed="' + liked + '">' +
          '<span class="act__label">좋아요</span> ' + likeCountOf(post) + '</button>' +
        '<button class="act" type="button" data-comments="' + esc(post.id) + '" aria-expanded="' + open + '">' +
          '<span class="act__label">댓글</span> ' + comments.length + '</button>' +
        (isMine ? '' : '<button class="act act--dm" type="button" data-dm-open="' + esc(post.nick) + '">1:1 메시지</button>') +
        '<button class="act act--more" type="button" data-more="' + esc(post.id) + '">' + (open ? '접기' : '더 보기') + '</button>' +
      '</div>' +
      commentHTML +
    '</article>';
  }

  function renderBoard() {
    var postsAll = allPosts();
    var feedsAll = allFeeds();

    var catsHTML = POST_CATS.map(function (cat) {
      var n = cat.key === 'all' ? postsAll.length : postsAll.filter(function (p) { return p.cat === cat.key; }).length;
      return '<button class="cat' + (state.communityCat === cat.key ? ' is-active' : '') + '" type="button" data-cat="' + esc(cat.key) + '">' +
        '<span>' + esc(cat.label) + '</span><span class="cat__n">' + n + '</span></button>';
    }).join('');
    $('#communityCats').innerHTML = catsHTML;

    var filterBox = $('#boardFilters');
    if (filterBox) {
      var kinds = [
        { key: 'all', label: '전체' },
        { key: 'feed', label: '사진 피드' },
        { key: 'post', label: '후기글' }
      ];
      filterBox.innerHTML = kinds.map(function (k) {
        var on = state.boardFilter === k.key;
        var n = k.key === 'all' ? feedsAll.length + postsAll.length : k.key === 'feed' ? feedsAll.length : postsAll.length;
        return '<button class="chip chip--sm' + (on ? ' is-active' : '') + '" type="button" data-board-filter="' + k.key + '" aria-pressed="' + on + '">' +
          esc(k.label) + '<span class="chip__count">' + n + '</span></button>';
      }).join('');
    }

    var posts = postsAll.filter(function (p) {
      return state.communityCat === 'all' || p.cat === state.communityCat;
    });
    var showFeeds = state.boardFilter !== 'post' && state.communityCat === 'all';
    var showPosts = state.boardFilter !== 'feed';

    var items = [];
    if (showFeeds) {
      items = items.concat(feedsAll.map(function (f) { return { type: 'feed', at: f.createdAt, feed: f }; }));
    }
    if (showPosts) {
      items = items.concat(posts.map(function (p) { return { type: 'post', at: p.createdAt, post: p }; }));
    }

    if (state.communitySort === 'likes') {
      items.sort(function (a, b) {
        var la = a.type === 'feed' ? feedLikeCount(a.feed) : likeCountOf(a.post);
        var lb = b.type === 'feed' ? feedLikeCount(b.feed) : likeCountOf(b.post);
        return lb - la;
      });
    } else if (state.communitySort === 'comments') {
      items.sort(function (a, b) {
        var ca = a.type === 'feed' ? feedCommentsOf(a.feed.id).length : commentsOf(a.post.id).length;
        var cb = b.type === 'feed' ? feedCommentsOf(b.feed.id).length : commentsOf(b.post.id).length;
        return cb - ca;
      });
    } else {
      items.sort(function (a, b) {
        return (new Date(b.at).getTime() || 0) - (new Date(a.at).getTime() || 0);
      });
    }

    $('#postCount').textContent = items.length + '개';
    $('#postEmpty').hidden = items.length !== 0;

    $('#postList').innerHTML = items.map(function (item) {
      return item.type === 'feed' ? feedCardHTML(item.feed) : postCardHTML(item.post);
    }).join('');
  }

  /* ---------- 커뮤니티 탭 · 오픈 채팅방 · 1:1 메시지 ---------- */

  function clockOf(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function chatRoomOf(id) {
    for (var i = 0; i < CHAT_ROOMS.length; i += 1) if (CHAT_ROOMS[i].id === id) return CHAT_ROOMS[i];
    return CHAT_ROOMS[0];
  }

  function chatMessagesOf(roomId) {
    var list = (SEED_CHAT[roomId] || []).slice();
    store.keys('chat:' + roomId + ':').forEach(function (key) {
      var m = store.get(key);
      if (m && m.text) list.push(m);
    });
    return list.sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
  }

  function dmMessagesOf(peer) {
    var list = [];
    store.keys('dm:' + peer + ':').forEach(function (key) {
      var m = store.get(key);
      if (m && m.text) list.push(m);
    });
    return list.sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
  }

  // 저장된 1:1 대화의 상대 목록 (마지막 메시지가 최근인 순서)
  function dmPeers() {
    var seen = {};
    var out = [];
    store.keys('dm:').forEach(function (key) {
      var rest = key.slice(3);
      var cut = rest.lastIndexOf(':');
      if (cut < 1) return;
      var peer = rest.slice(0, cut);
      if (!peer || seen[peer]) return;
      seen[peer] = true;
      out.push(peer);
    });
    return out.sort(function (a, b) {
      var la = dmMessagesOf(a);
      var lb = dmMessagesOf(b);
      var ta = la.length ? new Date(la[la.length - 1].createdAt).getTime() : 0;
      var tb = lb.length ? new Date(lb[lb.length - 1].createdAt).getTime() : 0;
      return tb - ta;
    });
  }

  function chatLogHTML(list, emptyText) {
    if (!list.length) return '<p class="chatlog__empty">' + esc(emptyText) + '</p>';
    return list.map(function (m) {
      var mine = !!(state.session && m.userId && m.userId === state.session.id);
      return '<div class="msg' + (mine ? ' msg--mine' : '') + '">' +
        '<span class="msg__avatar" aria-hidden="true">' + esc((m.nick || 'C').slice(0, 1)) + '</span>' +
        '<div class="msg__body">' +
          '<div class="msg__meta"><span class="msg__who">' + esc(mine ? '나' : m.nick) + '</span>' +
            '<span class="msg__time">' + esc(clockOf(m.createdAt)) + '</span></div>' +
          '<p class="msg__text">' + esc(m.text) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function scrollChatToEnd(id) {
    var box = document.getElementById(id);
    if (box) box.scrollTop = box.scrollHeight;
  }

  function renderCommunityTabs() {
    var counts = { board: allPosts().length + allFeeds().length, rooms: CHAT_ROOMS.length, dm: dmPeers().length };
    $$('[data-ctab]').forEach(function (btn) {
      var key = btn.getAttribute('data-ctab');
      var on = state.cTab === key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      var n = btn.querySelector('.subtab__n');
      if (n) n.textContent = counts[key] || 0;
    });
    $$('[data-ctab-panel]').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-ctab-panel') !== state.cTab;
    });
    var writeBtn = document.getElementById('writePostBtn');
    if (writeBtn) writeBtn.hidden = state.cTab !== 'board';
  }

  function renderChatRooms() {
    var listEl = $('#roomList');
    if (!listEl) return;

    listEl.innerHTML = CHAT_ROOMS.map(function (room) {
      var msgs = chatMessagesOf(room.id);
      var last = msgs.length ? msgs[msgs.length - 1] : null;
      var on = state.chatRoom === room.id;
      return '<button class="room' + (on ? ' is-active' : '') + '" type="button" data-room="' + esc(room.id) + '" aria-pressed="' + on + '">' +
        '<span class="room__top"><span class="room__name">' + esc(room.name) + '</span>' +
          '<span class="room__n">' + msgs.length + '</span></span>' +
        '<span class="room__desc">' + esc(room.desc) + '</span>' +
        '<span class="room__last">' + esc(last ? (last.nick + ': ' + shorten(last.text, 26)) : '첫 메시지를 남겨 보세요') + '</span>' +
      '</button>';
    }).join('');

    var room = chatRoomOf(state.chatRoom);
    var head = $('#chatHead');
    if (head) {
      head.innerHTML = '<div class="chathead__text">' +
          '<p class="chathead__title">' + esc(room.name) + '</p>' +
          '<p class="chathead__desc">' + esc(room.desc) + '</p>' +
        '</div>' +
        '<span class="chathead__badge"><span class="chathead__dot" aria-hidden="true"></span>공개 채팅</span>';
    }
    var log = $('#chatLog');
    if (log) log.innerHTML = chatLogHTML(chatMessagesOf(room.id), '아직 대화가 없습니다. 첫 메시지를 남겨 보세요.');
    var input = $('#chatInput');
    if (input) input.placeholder = state.session ? '메시지를 입력해 주세요' : '로그인하고 메시지를 남겨 보세요';
    scrollChatToEnd('chatLog');
  }

  function renderDM() {
    var listEl = $('#dmList');
    if (!listEl) return;

    var peers = dmPeers();
    // 지금 열어 둔 대화는 아직 메시지가 없어도 목록에 보여 줍니다
    if (state.dmPeer && peers.indexOf(state.dmPeer) === -1) peers = [state.dmPeer].concat(peers);
    var rows = peers.map(function (peer) {
      var msgs = dmMessagesOf(peer);
      var last = msgs.length ? msgs[msgs.length - 1] : null;
      var on = state.dmPeer === peer;
      return '<button class="dmrow' + (on ? ' is-active' : '') + '" type="button" data-dm-open="' + esc(peer) + '" aria-pressed="' + on + '">' +
        '<span class="dmrow__avatar" aria-hidden="true">' + esc(peer.slice(0, 1)) + '</span>' +
        '<span class="dmrow__body">' +
          '<span class="dmrow__top"><span class="dmrow__name">' + esc(peer) + '</span>' +
            '<span class="dmrow__time">' + esc(last ? clockOf(last.createdAt) : '') + '</span></span>' +
          '<span class="dmrow__last">' + esc(last ? shorten(last.text, 24) : '대화를 시작해 보세요') + '</span>' +
        '</span>' +
      '</button>';
    }).join('');

    if (!peers.length) {
      var authors = [];
      allPosts().forEach(function (p) {
        if (state.session && p.userId === state.session.id) return;
        if (authors.indexOf(p.nick) !== -1) return;
        authors.push(p.nick);
      });
      rows = '<p class="dm__empty-note">아직 내 대화가 없습니다. 게시판 글의 <b>1:1 메시지</b>를 누르거나,<br>아래 글쓴이에게 먼저 말을 걸어 보세요.</p>' +
        '<p class="dm__suggest-title">최근 글쓴이</p>' +
        '<div class="dm__suggest">' + authors.slice(0, 4).map(function (nick) {
          return '<button class="dm__suggest-item" type="button" data-dm-open="' + esc(nick) + '">' +
            '<span class="dmrow__avatar" aria-hidden="true">' + esc(nick.slice(0, 1)) + '</span>' +
            '<span class="dm__suggest-name">' + esc(nick) + '</span>' +
            '<span class="dm__suggest-arrow" aria-hidden="true">→</span>' +
          '</button>';
        }).join('') + '</div>';
    }
    listEl.innerHTML = rows;
    var dmCountEl = $('#dmCount');
    if (dmCountEl) dmCountEl.textContent = peers.length;

    var head = $('#dmHead');
    var log = $('#dmLog');
    var form = $('#dmForm');
    if (!head || !log || !form) return;

    if (!state.dmPeer) {
      head.innerHTML = '<div class="chathead__text">' +
          '<p class="chathead__title">1:1 메시지</p>' +
          '<p class="chathead__desc">게시판 글쓴이와 개인적으로 이야기해 보세요</p>' +
        '</div>' +
        '<span class="chathead__badge chathead__badge--quiet">비공개</span>';
      log.innerHTML = '<div class="chatlog__empty chatlog__empty--big">' +
        '<b>대화를 선택해 주세요</b>' +
        '<span>게시판에서 ‘1:1 메시지’를 누르면 이곳에 대화가 열립니다. 카페 정보나 동행 여부를 물어볼 수 있어요.</span>' +
      '</div>';
      form.hidden = true;
      return;
    }

    var peer = state.dmPeer;
    var msgs = dmMessagesOf(peer);
    head.innerHTML = '<div class="chathead__peer">' +
        '<span class="dmrow__avatar" aria-hidden="true">' + esc(peer.slice(0, 1)) + '</span>' +
        '<div class="chathead__text"><p class="chathead__title">' + esc(peer) + '</p>' +
          '<p class="chathead__desc">게시판 글쓴이 · 1:1 대화</p></div>' +
      '</div>';
    log.innerHTML = chatLogHTML(msgs, peer + '님에게 첫 메시지를 보내 보세요.');
    form.hidden = false;
    var input = $('#dmInput');
    if (input) {
      input.placeholder = peer + '님에게 메시지 보내기';
      input.value = '';
    }
    scrollChatToEnd('dmLog');
  }

  function renderCommunity() {
    renderCommunityTabs();
    renderBoard();
    renderChatRooms();
    renderDM();
  }

  function switchCTab(tab) {
    if (['board', 'rooms', 'dm'].indexOf(tab) === -1) return;
    state.cTab = tab;
    renderCommunity();
  }

  // 모바일에서는 대화창이 화면 아래에 있어, 방/대화를 열면 대화창을 화면 위로 올립니다
  function scrollChatIntoView(selector) {
    if (window.innerWidth > 960) return;
    var box = document.querySelector(selector);
    if (!box) return;
    var top = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 112;
    window.scrollTo({ top: top > 0 ? top : 0, behavior: 'instant' });
  }

  function openRoom(roomId) {
    if (!chatRoomOf(roomId)) return;
    state.chatRoom = roomId;
    state.cTab = 'rooms';
    renderCommunity();
    scrollChatToEnd('chatLog');
  }

  function pickRoom(roomId) {
    openRoom(roomId);
    scrollChatIntoView('.rooms__main');
  }

  function openDM(peer) {
    if (!peer) return;
    if (!state.session) {
      state.pendingAuth = { type: 'dm', nick: peer };
      openAuthModal('1:1 메시지를 보내려면 로그인이 필요합니다', peer + '님에게 카페 정보나 동행 여부를 물어볼 수 있습니다.');
      return;
    }
    state.dmPeer = peer;
    state.cTab = 'dm';
    renderCommunity();
    scrollChatToEnd('dmLog');
    var input = $('#dmInput');
    if (input) input.focus({ preventScroll: true });
    scrollChatIntoView('.dm__main');
  }

  function sendChat(roomId, text) {
    var value = String(text || '').trim();
    if (!state.session) {
      state.pendingAuth = { type: 'chat', room: roomId, text: value };
      openAuthModal('메시지를 보내려면 로그인이 필요합니다', '체험 계정으로 바로 들어와 대화를 이어갈 수 있습니다.');
      return;
    }
    if (!value) { toast('메시지를 입력해 주세요'); return; }
    var id = uid('chat');
    store.set('chat:' + roomId + ':' + id, {
      id: id, roomId: roomId, userId: state.session.id, nick: state.session.nick,
      text: value, createdAt: new Date().toISOString()
    });
    var input = $('#chatInput');
    if (input) input.value = '';
    renderCommunity();
    scrollChatToEnd('chatLog');
  }

  function sendDM(peer, text) {
    var value = String(text || '').trim();
    if (!state.session) {
      state.pendingAuth = { type: 'dm', nick: peer, text: value };
      openAuthModal('1:1 메시지를 보내려면 로그인이 필요합니다', peer + '님에게 카페 정보나 동행 여부를 물어볼 수 있습니다.');
      return;
    }
    if (!value) { toast('메시지를 입력해 주세요'); return; }
    var id = uid('dm');
    store.set('dm:' + peer + ':' + id, {
      id: id, peer: peer, userId: state.session.id, nick: state.session.nick,
      text: value, createdAt: new Date().toISOString()
    });
    var input = $('#dmInput');
    if (input) input.value = '';
    renderCommunity();
    scrollChatToEnd('dmLog');
  }

  function toggleLike(postId) {
    if (!state.session) {
      state.pendingAuth = { type: 'like', postId: postId };
      openAuthModal('좋아요를 누르려면 로그인이 필요합니다');
      return;
    }
    var key = 'like:' + postId + ':' + state.session.id;
    if (store.get(key) === true) {
      store.remove(key);
      toast('좋아요를 취소했습니다');
    } else {
      store.set(key, true);
      toast('좋아요를 남겼습니다');
    }
    renderCommunity();
  }

  function addComment(postId, text) {
    if (!state.session) {
      openAuthModal('댓글을 쓰려면 로그인이 필요합니다');
      return;
    }
    var value = text.trim();
    if (!value) { toast('댓글 내용을 입력해 주세요'); return; }
    var id = uid('cmt');
    store.set('comment:' + postId + ':' + id, {
      id: id, postId: postId, userId: state.session.id, nick: state.session.nick,
      text: value, createdAt: new Date().toISOString()
    });
    if (state.openComments.indexOf(postId) === -1) state.openComments.push(postId);
    toast('댓글을 남겼습니다');
    renderCommunity();
  }

  function openCompose() {
    if (!state.session) {
      state.pendingAuth = { type: 'post' };
      openAuthModal('글을 쓰려면 로그인이 필요합니다');
      return;
    }
    var options = POST_CATS.filter(function (c) { return c.key !== 'all'; }).map(function (c) {
      return '<option value="' + esc(c.key) + '">' + esc(c.label) + '</option>';
    }).join('');

    openModal('글쓰기', '' +
      '<form class="compose" id="composeForm" novalidate>' +
        '<div class="field">' +
          '<label class="field__label" for="postCat">게시판</label>' +
          '<select class="select" id="postCat" name="cat">' + options + '</select>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field__label" for="postTitle">제목</label>' +
          '<input class="input" id="postTitle" name="title" maxlength="60" placeholder="예) 성수 감성샷 코스 공유합니다">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field__label" for="postBody">내용</label>' +
          '<textarea class="textarea" id="postBody" name="body" maxlength="1200" placeholder="직접 다녀온 카페 이야기를 남겨 주세요. #해시태그를 넣으면 카페 찾기에서 바로 찾을 수 있어요."></textarea>' +
        '</div>' +
        '<p class="formerror" id="composeError" role="alert" hidden></p>' +
        '<button class="btn btn--solid btn--block" type="submit">등록하기</button>' +
      '</form>');

    setTimeout(function () {
      var input = $('#postTitle');
      if (input) input.focus();
    }, 60);
  }

  /* ==========================================================
     11. 마이페이지 — 프로필 · 내 피드 · 찜 · 리뷰 · 글
     ========================================================== */

  /* --- 내 피드 (인스타그램 스타일 개인 카페 피드) ---
     3열 정사각형 썸네일 · 한 카페에서 찍은 사진은 한 게시물로 묶어 넘겨 봅니다
     사진 업로드는 600px JPEG 0.75 로 줄여 저장 · localStorage 유지
     - images: 사진 여러 장(첫 장이 대표) · img(한 장)도 그대로 읽습니다
     - createdAt 은 그 카페에서 처음 찍은 시각, 좋아요는 가장 많이 받은 사진 기준입니다 */
  var FEED_SEEDS = [
    { id: 'seed-27', images: ['assets/visit-27.jpg'], cafe: '멜로', region: '대전 서구 갈마', caption: '갈마동 멜로. 멜로 파르페와 딸기라떼. 파르페가 진짜 큽니다.', likes: 181, createdAt: '2026-12-11T14:05:00' },
    { id: 'seed-14', images: ['assets/visit-14.jpg'], cafe: '썸머나츠', region: '대전 유성 원신흥', caption: '썸머나츠 트레이. 케이크도 컵도 전부 키티라서 먹기 전에 사진만 열 장 찍었어요.', likes: 187, createdAt: '2026-12-11T11:20:00' },
    { id: 'seed-11', images: ['assets/visit-11.jpg', 'assets/visit-12.jpg', 'assets/visit-13.jpg'], cafe: '테르소', region: '경기 수원 행궁동', caption: '행궁동 테르소. 창가 고양이가 코인사를 해 주고, 수플레 나오는 20분 동안 골목 입구 화분 선반까지 구경했어요.', likes: 168, createdAt: '2026-12-10T15:40:00' },
    { id: 'seed-6', images: ['assets/visit-02.jpg'], cafe: '시나모롤 스위트카페', region: '서울 마포구 홍대', caption: '들어가자마자 시나모롤 천국. 컵케이크부터 피치소다까지 다 귀여워서 사진만 열 장 찍었다.', likes: 138, createdAt: '2026-12-09T16:40:00' },
    { id: 'seed-1', images: ['assets/visit-01.jpg'], cafe: '헬로키티 애플 카페', region: '서울 중구 명동', caption: '명동 들렀다가 키티 케이크. 귀여워서 못 먹을 뻔.', likes: 142, createdAt: '2026-12-08T15:20:00' },
    { id: 'seed-2', images: ['assets/visit-03.jpg', 'assets/visit-15.jpg', 'assets/visit-16.jpg', 'assets/visit-17.jpg', 'assets/visit-18.jpg'], cafe: '더 티 캐디', region: '서울 마포구 연남', caption: '연남동 더 티 캐디. 3단 트레이 애프터눈티부터 벽 가득한 마리쥬 프레르 틴, 금색 거울 자리까지 — 테이블만 계속 찍게 됩니다.', likes: 154, createdAt: '2026-12-07T11:40:00' },
    { id: 'seed-4', images: ['assets/visit-08.jpg', 'assets/visit-25.jpg', 'assets/visit-26.jpg'], cafe: '로크하우스', region: '대전 중구 은행동', caption: '은행동 로크하우스. 꿈돌이과일파르페에 소품숍 코너, 별 가랜드 걸린 창가 자리까지 한 바퀴 돌았어요.', likes: 131, createdAt: '2026-12-05T18:05:00' },
    { id: 'seed-5', images: ['assets/visit-10.jpg', 'assets/visit-19.jpg', 'assets/visit-20.jpg', 'assets/visit-21.jpg'], cafe: '어스17', region: '강원 춘천', caption: '춘천 어스17. 돌담길 입구부터 잔디 마당, 해 질 무렵 하늘까지 다 예뻐요. 소양강 보면서 아인슈페너.', likes: 203, createdAt: '2026-12-04T17:30:00' },
    { id: 'seed-7', images: ['assets/visit-04.jpg'], cafe: '토끼풀하우스', region: '인천 연수구 송도', caption: '송도 토끼풀하우스. 토끼 케이크에 파스텔 소품, 거울 포토존까지 한 바퀴 돌았다.', likes: 121, createdAt: '2026-12-03T15:10:00' },
    { id: 'seed-8', images: ['assets/visit-06.jpg', 'assets/visit-05.jpg'], cafe: '미뉴브', region: '대전 중구 대흥', caption: '대흥동 미뉴브. 첫 방문엔 계절 메뉴, 두 번째엔 꿈돌이 크레이프 케이크. 계절이 바뀌어도 또 가게 됩니다.', likes: 96, createdAt: '2026-12-02T13:25:00' },
    { id: 'seed-9', images: ['assets/visit-07.jpg', 'assets/visit-22.jpg', 'assets/visit-23.jpg', 'assets/visit-24.jpg'], cafe: '샤르망', region: '대전 중구 은행동', caption: '은행동 샤르망. 메론파르페부터 입구 리락쿠마, 캐릭터 스티커 벽까지 — 사진 찍을 자리가 끝없는 곳.', likes: 149, createdAt: '2026-12-01T19:05:00' },
    { id: 'seed-10', images: ['assets/visit-09.jpg'], cafe: '카페 데오', region: '대전 서구 도안', caption: '도안동 카페 데오. 자정까지 해서 늦게 들르기 좋고, 딸기 빙수는 여름이 아니어도 맛있다.', likes: 104, createdAt: '2026-11-30T21:15:00' }
  ];

  var FEED_PICKS = [
    'assets/visit-01.jpg', 'assets/visit-02.jpg', 'assets/visit-03.jpg', 'assets/visit-04.jpg', 'assets/visit-05.jpg',
    'assets/visit-06.jpg', 'assets/visit-07.jpg', 'assets/visit-08.jpg', 'assets/visit-09.jpg', 'assets/visit-10.jpg',
    'assets/visit-11.jpg', 'assets/visit-12.jpg', 'assets/visit-13.jpg', 'assets/visit-14.jpg', 'assets/visit-15.jpg',
    'assets/visit-16.jpg', 'assets/visit-17.jpg', 'assets/visit-18.jpg', 'assets/visit-19.jpg', 'assets/visit-20.jpg',
    'assets/visit-21.jpg', 'assets/visit-22.jpg', 'assets/visit-23.jpg', 'assets/visit-24.jpg', 'assets/visit-25.jpg',
    'assets/visit-26.jpg', 'assets/visit-27.jpg'
  ];

  /* --- 커뮤니티에 미리 들어가 있는 다른 사람들의 사진 피드 (가상) ---
     방문 사진(visit-01~10)은 모두 내 피드에 올라가 있으므로, 여기서는 다른 카페 사진만 씁니다 */
  var SEED_FEEDS = [
    { id: 'cf6', nick: '필름러버', userId: 'seed-film', img: 'assets/cafe-01.jpg', cafe: '센터커피 서울숲점', region: '서울 성동구 성수', caption: '서울숲이 창에 걸린 자리. 오전 햇살이 제일 좋아요. #햇살맛집 #감성샷', likes: 58, createdAt: '2026-12-09T09:40:00' },
    { id: 'cf7', nick: '삼청동주민', userId: 'seed-samcheong', img: 'assets/cafe-05.jpg', cafe: '나무사이로 내자', region: '서울 종로구 서촌', caption: '한옥 마당 자리. 이 시간이 제일 예뻐요. #한옥카페 #조용한카공', likes: 47, createdAt: '2026-12-08T11:05:00' },
    { id: 'cf8', nick: '송도러', userId: 'seed-songdo', img: 'assets/cafe-23.jpg', cafe: '스탠다드 스퀘어', region: '인천 연수구 송도', caption: '송도 대로변 통창 자리. 평일 오전이 한적해요. #감성샷 #조용한카공', likes: 39, createdAt: '2026-12-08T08:40:00' },
    { id: 'cf9', nick: '부산필름', userId: 'seed-busan', img: 'assets/cafe-40.jpg', cafe: '워킹홀리데이', region: '부산 수영구 광안리', caption: '광안대교 노을. 필름으로 담으니 더 좋았습니다. #오션뷰 #노을맛집', likes: 96, createdAt: '2026-12-07T19:20:00' },
    { id: 'cf10', nick: '말차러버', userId: 'seed-matcha', img: 'assets/cafe-33.jpg', cafe: '보사노바 커피로스터스 강릉점', region: '강원 강릉 안목', caption: '안목 바다가 창을 가득 채워요. 조용해서 좋았습니다. #오션뷰 #감성샷', likes: 71, createdAt: '2026-12-06T13:30:00' },
    { id: 'cf11', nick: '애월한달', userId: 'seed-aewol', img: 'assets/cafe-45.jpg', cafe: '봄날', region: '제주 제주시 애월', caption: '돌담 너머 바다. 오늘 파도 색 진짜 예뻤어요. #오션뷰 #우드톤', likes: 84, createdAt: '2026-12-06T17:50:00' },
    { id: 'cf12', nick: '성수산책', userId: 'seed-seongsu', img: 'assets/cafe-04.jpg', cafe: '어니언 성수', region: '서울 성동구 성수', caption: '벽돌 공장에 큼직한 onion 간판. 팡도르 나오는 시간에 맞춰 갔어요. #감성샷 #성수', likes: 67, createdAt: '2026-12-08T10:20:00' },
    { id: 'cf13', nick: '창고러버', userId: 'seed-changgo', img: 'assets/cafe-13.jpg', cafe: '대림창고', region: '서울 성동구 성수', caption: '천장 높은 창고 홀에서 커피 한 잔. 사람 많아도 넓어서 답답하지 않아요. #데이트 #감성샷', likes: 52, createdAt: '2026-12-07T15:10:00' },
    { id: 'cf14', nick: '경주한달', userId: 'seed-gyeongju', img: 'assets/cafe-44.jpg', cafe: '오마모리 경주', region: '경북 경주 황리단길', caption: '한옥 안에 일본풍 소품. 말차빙수 먹으러 황리단길 들렀어요. #한옥카페 #일본풍', likes: 61, createdAt: '2026-12-06T09:30:00' },
    { id: 'cf15', nick: '양평주말', userId: 'seed-yangpyeong', img: 'assets/cafe-22.jpg', cafe: '테라로사 서종점', region: '경기 양평 서종', caption: '북한강 앞 테라로사. 주말 오전에 가면 창가 자리가 널널해요. #오션뷰 #카공', likes: 73, createdAt: '2026-12-05T11:00:00' }
  ];

  var SEED_FEED_COMMENTS = [
    { id: 'fc1', feedId: 'seed-6', nick: '핑크덕후', text: '여기 컵케이크 진짜 귀엽죠 🍓', createdAt: '2026-12-09T17:02:00' },
    { id: 'fc2', feedId: 'seed-7', nick: '주말나들이', text: '송도에 이런 곳이 있었네요. 주차는 편한가요?', createdAt: '2026-12-03T16:20:00' },
    { id: 'fc3', feedId: 'seed-9', nick: '밤샘러', text: '메론파르페 시즌 언제까지예요?', createdAt: '2026-12-01T20:05:00' },
    { id: 'fc4', feedId: 'cf7', nick: '조용한사람', text: '한옥 마당 조용해서 저도 좋았어요.', createdAt: '2026-12-08T13:10:00' },
    { id: 'fc5', feedId: 'cf11', nick: '제주한달살이', text: '이번 주에 가볼게요!', createdAt: '2026-12-06T19:00:00' }
  ];

  function myFeeds() {
    if (!state.session) return [];
    return store.keys('feed:' + state.session.id + ':')
      .map(function (key) { return store.get(key); })
      .filter(function (f) { return f && feedPhotosOf(f).length; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  // 한 게시물의 사진 목록 — images(여러 장) 배열과 img(한 장) 를 모두 받아 줍니다.
  // 예전에 올린 피드처럼 img 한 장만 있어도 그대로 한 장짜리 게시물로 읽습니다.
  function feedPhotosOf(feed) {
    if (!feed) return [];
    var out = [];
    if (Array.isArray(feed.images)) {
      feed.images.forEach(function (item) {
        if (typeof item === 'string' && item) out.push(item);
        else if (item && typeof item.src === 'string' && item.src) out.push(item.src);
      });
    }
    if (!out.length && feed.img) out.push(String(feed.img));
    return out;
  }

  // 시드 피드를 저장소에 넣을 때의 모양 — img(한 장) + images(여러 장)를 함께 남겨
  // 예전 코드와 새 코드가 같은 기록을 읽을 수 있게 합니다
  function feedSeedRecord(seed, userId) {
    var photos = feedPhotosOf(seed);
    return {
      id: seed.id, userId: userId, img: photos[0] || '', images: photos,
      cafe: seed.cafe, region: seed.region, caption: seed.caption,
      likes: seed.likes, createdAt: seed.createdAt
    };
  }

  // 체험 계정 · 간편로그인 첫 로그인에 예쁜 피드를 채워 둡니다 (회원가입 계정은 빈 상태)
  // v3 까지는 사진을 한 장씩 따로 올렸으므로, 같은 카페 사진을 한 게시물로 묶은 v4 로 한 번만 바꿔 줍니다.
  // 예전 시드 키(seed-3 · seed-15 …)만 지우고, 내가 직접 올린 피드(fd…)는 그대로 둡니다.
  var FEED_SEEDED_KEY = 'feedseeded-v4:';

  function seedFeeds(userId) {
    if (store.get(FEED_SEEDED_KEY + userId)) return;
    var seedIds = FEED_SEEDS.map(function (seed) { return seed.id; });
    store.keys('feed:' + userId + ':').forEach(function (key) {
      var id = key.slice(key.lastIndexOf(':') + 1);
      if (id.indexOf('seed-') !== 0) return;
      if (seedIds.indexOf(id) !== -1) return;
      store.remove(key);
    });
    FEED_SEEDS.forEach(function (seed) {
      store.set('feed:' + userId + ':' + seed.id, feedSeedRecord(seed, userId));
    });
    store.set(FEED_SEEDED_KEY + userId, true);
  }

  // 여러 장 사진 표시 — 겹친 사각형 아이콘
  function feedLayersIcon() {
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<rect x="8" y="3.5" width="12.5" height="12.5" rx="3"/>' +
      '<path d="M16.5 20.5H6.5a3 3 0 0 1-3-3v-10"/></svg>';
  }

  function feedGridHTML(list) {
    if (!list.length) {
      return '<div class="empty empty--sm feed-empty">' +
        '<p class="empty__title">아직 올린 피드가 없습니다</p>' +
        '<p class="empty__desc">다녀온 카페 사진과 한 줄 기록을 남겨 보세요. 피드는 3열 그리드로 모입니다.</p>' +
        '<button class="btn btn--solid btn--sm" type="button" data-feed-new="1">첫 피드 올리기</button>' +
      '</div>';
    }
    return '<div class="feedgrid">' + list.map(function (f) {
      var photos = feedPhotosOf(f);
      var n = photos.length;
      return '<button class="feedcell" type="button" data-feed="' + esc(f.id) + '" aria-label="' +
          esc((f.cafe || '카페') + ' 피드 보기' + (n > 1 ? ' · 사진 ' + n + '장' : '')) + '">' +
        '<img src="' + esc(photos[0]) + '" alt="' + esc(f.caption || f.cafe || '카페 피드 사진') + '" loading="lazy" decoding="async">' +
        (n > 1 ? '<span class="feedcell__count" aria-hidden="true">' + feedLayersIcon() + n + '</span>' : '') +
        '<span class="feedcell__hover">' +
          '<span class="feedcell__likes">♥ ' + Number(f.likes || 0).toLocaleString('ko-KR') + '</span>' +
          '<span class="feedcell__cafe">' + esc(f.cafe || '') + '</span>' +
        '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  // ---- 피드 공통 (내 피드 + 커뮤니티에 공개되는 피드) ----
  function normalizeFeed(f) {
    var photos = feedPhotosOf(f);
    return {
      id: f.id,
      userId: f.userId || '',
      nick: f.nick || '카페모아',
      img: photos[0] || '',
      images: photos,
      photos: photos,
      cafe: f.cafe || '',
      region: f.region || '',
      caption: f.caption || '',
      likes: Number(f.likes || 0),
      createdAt: f.createdAt || new Date().toISOString(),
      mine: !!(state.session && f.userId && f.userId === state.session.id)
    };
  }

  // 커뮤니티에는 시드 피드 + 내가 올린 피드(전체 공개)가 함께 보입니다
  // 내 방문 사진 27장은 로그인하지 않은 방문자에게도 '새이'의 피드로 보입니다
  function allFeeds() {
    var out = SEED_FEEDS.map(normalizeFeed);
    FEED_SEEDS.forEach(function (f) {
      out.push(normalizeFeed({
        id: f.id, userId: 'seed-visit', nick: '새이', img: feedPhotosOf(f)[0], images: feedPhotosOf(f),
        cafe: f.cafe, region: f.region, caption: f.caption, likes: f.likes, createdAt: f.createdAt
      }));
    });
    if (state.session) {
      store.keys('feed:' + state.session.id + ':').forEach(function (key) {
        var f = store.get(key);
        if (!f || !feedPhotosOf(f).length) return;
        if (FEED_SEEDS.some(function (seed) { return seed.id === f.id; })) return; // 위에서 이미 공개한 사진
        out.push(normalizeFeed(f));
      });
    }
    return out.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function findFeed(feedId) {
    for (var i = 0; i < SEED_FEEDS.length; i += 1) {
      if (SEED_FEEDS[i].id === feedId) return normalizeFeed(SEED_FEEDS[i]);
    }
    if (state.session) {
      var own = store.get('feed:' + state.session.id + ':' + feedId);
      if (own) return normalizeFeed(own);
    }
    // 로그인하지 않은 방문자도 커뮤니티에 공개된 '새이'의 피드는 열어 볼 수 있습니다
    for (var j = 0; j < FEED_SEEDS.length; j += 1) {
      if (FEED_SEEDS[j].id === feedId) {
        return normalizeFeed({
          id: FEED_SEEDS[j].id, userId: 'seed-visit', nick: '새이', images: feedPhotosOf(FEED_SEEDS[j]),
          cafe: FEED_SEEDS[j].cafe, region: FEED_SEEDS[j].region, caption: FEED_SEEDS[j].caption,
          likes: FEED_SEEDS[j].likes, createdAt: FEED_SEEDS[j].createdAt
        });
      }
    }
    return null;
  }

  function feedLikeCount(feed) {
    var extra = store.keys('feedlike:' + feed.id + ':').filter(function (key) {
      return store.get(key) === true;
    }).length;
    return feed.likes + extra;
  }

  function hasLikedFeed(feedId) {
    if (!state.session) return false;
    return store.get('feedlike:' + feedId + ':' + state.session.id) === true;
  }

  function feedCommentsOf(feedId) {
    var seed = SEED_FEED_COMMENTS.filter(function (c) { return c.feedId === feedId; });
    var mine = [];
    store.keys('feedcomment:' + feedId + ':').forEach(function (key) {
      var c = store.get(key);
      if (c && c.text) mine.push(c);
    });
    return seed.concat(mine).sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); });
  }

  function toggleFeedLike(feedId) {
    var feed = findFeed(feedId);
    if (!feed) return;
    if (!state.session) {
      state.pendingAuth = { type: 'feedlike', feedId: feedId };
      openAuthModal('좋아요를 누르려면 로그인이 필요합니다', '로그인하면 피드에 하트와 댓글을 남길 수 있습니다.');
      return;
    }
    var key = 'feedlike:' + feedId + ':' + state.session.id;
    if (store.get(key) === true) {
      store.remove(key);
    } else {
      store.set(key, true);
    }
    refreshFeedViews(feedId);
  }

  function addFeedComment(feedId, text) {
    var value = String(text || '').trim();
    if (!state.session) {
      openAuthModal('댓글을 쓰려면 로그인이 필요합니다');
      return;
    }
    if (value.length < 1) return;
    var id = uid('fc');
    store.set('feedcomment:' + feedId + ':' + id, {
      id: id, feedId: feedId, nick: state.session.nick, userId: state.session.id,
      text: value.slice(0, 120), createdAt: new Date().toISOString()
    });
    if (state.openFeedComments.indexOf(feedId) === -1) state.openFeedComments.push(feedId);
    toast('댓글을 남겼습니다');
    refreshFeedViews(feedId);
  }

  // 클립보드 복사 → Web Share API → 안내 토스트
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
      return;
    }
    done(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function shareFeed(feedId) {
    var feed = findFeed(feedId);
    if (!feed) return;
    var base = location.href.split('#')[0];
    var link = base + '#feed=' + encodeURIComponent(feed.id);
    var text = (feed.cafe || '카페모아') + ' · ' + (feed.caption || '카페 피드');

    if (navigator.share) {
      try {
        navigator.share({ title: '카페모아', text: text, url: link }).then(function () {
          toast('피드를 공유했습니다');
        }, function () {
          copyText(link, function (ok) {
            toast(ok ? '피드 링크를 복사했습니다' : '이 브라우저에서는 공유를 지원하지 않습니다');
          });
        });
        return;
      } catch (err) { /* 아래 복사로 진행 */ }
    }
    copyText(link, function (ok) {
      toast(ok ? '피드 링크를 복사했습니다' : '이 브라우저에서는 공유를 지원하지 않습니다');
    });
  }

  function refreshFeedViews(feedId) {
    if (isModalOpen() && state.modal.type === 'feed' && state.feedOpen === feedId) {
      renderFeedDetail(feedId, true);
    }
    if (state.view === 'community') renderCommunity();
    if (state.view === 'mypage') renderMypage();
  }

  function feedCommentsBoxHTML(feed) {
    var comments = feedCommentsOf(feed.id);
    return '<div class="comments">' +
      (comments.length
        ? comments.map(function (c) {
            return '<div class="comment"><span class="comment__who">' + esc(c.nick) + '</span>' +
              '<span class="comment__text">' + esc(c.text) + '</span></div>';
          }).join('')
        : '<p class="muted-note">첫 댓글을 남겨 보세요.</p>') +
      (state.session
        ? '<form class="comment-form" data-feed-comment-form="' + esc(feed.id) + '">' +
            '<label class="sr-only" for="fcmt-' + esc(feed.id) + '">댓글 입력</label>' +
            '<input class="input" id="fcmt-' + esc(feed.id) + '" name="feedcomment" maxlength="120" placeholder="댓글을 남겨 보세요" autocomplete="off">' +
            '<button class="btn btn--solid btn--sm" type="submit">등록</button>' +
          '</form>'
        : '<p class="muted-note">댓글을 쓰려면 로그인이 필요합니다.</p>') +
    '</div>';
  }

  function feedActionHTML(feed) {
    var likes = feedLikeCount(feed);
    var liked = hasLikedFeed(feed.id);
    var comments = feedCommentsOf(feed.id);
    var open = state.openFeedComments.indexOf(feed.id) !== -1;
    return '<button class="act act--heart' + (liked ? ' is-on' : '') + '" type="button" data-feed-like="' + esc(feed.id) + '" aria-pressed="' + liked + '">' +
        '<span class="act__ico" aria-hidden="true">♥</span><span class="act__label">좋아요</span> ' + likes + '</button>' +
      '<button class="act" type="button" data-feed-comments="' + esc(feed.id) + '" aria-expanded="' + open + '">' +
        '<span class="act__label">댓글</span> ' + comments.length + '</button>' +
      '<button class="act act--share" type="button" data-feed-share="' + esc(feed.id) + '">' +
        '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/></svg>' +
        '<span class="act__label">공유하기</span></button>' +
      (feed.mine ? '' : '<button class="act act--dm" type="button" data-dm-open="' + esc(feed.nick) + '">1:1 메시지</button>');
  }

  /* --- 사진 넘기기 (인스타그램식 캐러셀) ---
     좌우 화살표 · 점 인디케이터 · 1 / N 카운터 · 옆으로 밀기(스와이프)
     커뮤니티 피드 카드와 상세 모달이 같은 마크업을 씁니다. */
  function feedCarouselHTML(feed, mode) {
    var photos = (feed && feed.photos && feed.photos.length) ? feed.photos : feedPhotosOf(feed);
    var n = photos.length;
    if (!n) return '';
    var card = mode === 'card';
    var alt = feed.caption || feed.cafe || '카페 피드 사진';
    var slides = photos.map(function (src, i) {
      var img = '<img src="' + esc(src) + '" alt="' + esc(alt) + (n > 1 ? ' · 사진 ' + (i + 1) + '/' + n : '') + '"' +
        ' draggable="false"' + (i === 0 ? '' : ' loading="lazy"') + ' decoding="async">';
      if (card) {
        return '<button class="fc__slide" type="button" data-feed="' + esc(feed.id) + '" tabindex="' + (i === 0 ? '0' : '-1') + '"' +
          (i === 0 ? '' : ' aria-hidden="true"') +
          ' aria-label="' + esc((feed.cafe || '카페') + ' 피드 크게 보기' + (n > 1 ? ' (사진 ' + (i + 1) + '/' + n + ')' : '')) + '">' + img + '</button>';
      }
      return '<div class="fc__slide"' + (i === 0 ? '' : ' aria-hidden="true"') + '>' + img + '</div>';
    }).join('');

    var extras = '';
    if (n > 1) {
      var dots = photos.map(function (src, i) {
        return '<button class="fc__dot' + (i === 0 ? ' is-on' : '') + '" type="button" data-fc-to="' + i + '"' +
          ' aria-label="' + (i + 1) + '번째 사진 보기"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
      }).join('');
      extras = '<button class="fc__nav fc__nav--prev" type="button" data-fc-prev="1" aria-label="이전 사진" disabled>' + chevronIcon('prev') + '</button>' +
        '<button class="fc__nav fc__nav--next" type="button" data-fc-next="1" aria-label="다음 사진">' + chevronIcon('next') + '</button>' +
        '<span class="fc__count" aria-live="polite"><b>1</b> / ' + n + '</span>' +
        '<div class="fc__dots">' + dots + '</div>';
    }

    return '<div class="fc fc--' + (card ? 'card' : 'detail') + '" data-fc="' + esc(feed.id) + '" data-count="' + n + '" data-index="0"' +
      ' role="group" aria-roledescription="사진 넘기기" aria-label="' + esc((feed.cafe || '카페') + ' 사진 ' + n + '장') + '">' +
      '<div class="fc__viewport"><div class="fc__track">' + slides + '</div></div>' +
      extras +
    '</div>';
  }

  function fcRootOf(el) {
    return (el && el.closest) ? el.closest('[data-fc]') : null;
  }

  // n번째 사진으로 — 처음·끝에서는 화살표가 멈춥니다
  function fcGo(root, index, animate) {
    if (!root) return;
    var n = Number(root.getAttribute('data-count')) || 0;
    if (n < 1) return;
    index = Math.max(0, Math.min(n - 1, Number(index) || 0));
    root.setAttribute('data-index', String(index));

    var track = $('.fc__track', root);
    if (track) {
      if (animate === false) track.classList.add('is-noanim');
      track.style.transform = 'translate3d(' + (-index * 100) + '%, 0, 0)';
      if (animate === false) { void track.offsetWidth; track.classList.remove('is-noanim'); }
    }
    var count = $('.fc__count', root);
    if (count) count.innerHTML = '<b>' + (index + 1) + '</b> / ' + n;
    $$('.fc__dot', root).forEach(function (dot) {
      var on = Number(dot.getAttribute('data-fc-to')) === index;
      dot.classList.toggle('is-on', on);
      if (on) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
    });
    $$('.fc__slide', root).forEach(function (slide, i) {
      var on = i === index;
      if (on) slide.removeAttribute('aria-hidden'); else slide.setAttribute('aria-hidden', 'true');
      if (slide.tagName === 'BUTTON') slide.tabIndex = on ? 0 : -1;
    });
    var prev = $('.fc__nav--prev', root);
    var next = $('.fc__nav--next', root);
    if (prev) prev.disabled = index <= 0;
    if (next) next.disabled = index >= n - 1;
  }

  function feedCarouselStep(el, dir) {
    var root = fcRootOf(el);
    if (!root) return;
    fcGo(root, (Number(root.getAttribute('data-index')) || 0) + dir, true);
  }

  // 사진을 옆으로 밀어 넘기기 (손가락 · 마우스 모두) — 민 뒤에는 상세가 열리지 않게 막습니다
  var fcSwipe = { el: null, x: 0, y: 0 };
  var fcClickBlockUntil = 0;

  function blockNextClick(ms) { fcClickBlockUntil = Date.now() + (ms || 320); }

  document.addEventListener('pointerdown', function (e) {
    var vp = (e.target instanceof Element) ? e.target.closest('.fc__viewport') : null;
    if (!vp) { fcSwipe.el = null; return; }
    fcSwipe.el = vp;
    fcSwipe.x = e.clientX;
    fcSwipe.y = e.clientY;
  });

  document.addEventListener('pointercancel', function () { fcSwipe.el = null; });

  // 사진을 끌면 브라우저 기본 끌기가 시작되어 스와이프가 취소되므로, 캐러셀 안에서는 끌기를 막습니다
  document.addEventListener('dragstart', function (e) {
    var el = e.target instanceof Element ? e.target : null;
    if (el && el.closest('.fc__viewport')) e.preventDefault();
  });

  document.addEventListener('pointerup', function (e) {
    if (!fcSwipe.el) return;
    var vp = fcSwipe.el;
    fcSwipe.el = null;
    var root = fcRootOf(vp);
    if (!root) return;
    var dx = e.clientX - fcSwipe.x;
    var dy = e.clientY - fcSwipe.y;
    if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    fcGo(root, (Number(root.getAttribute('data-index')) || 0) + (dx < 0 ? 1 : -1), true);
    blockNextClick(360);
  });

  function feedCardHTML(feed) {
    var open = state.openFeedComments.indexOf(feed.id) !== -1;
    return '<article class="feedpost" data-feed-card="' + esc(feed.id) + '">' +
      '<div class="feedpost__head">' +
        '<span class="feedpost__avatar" aria-hidden="true">' + esc((feed.nick || 'C').slice(0, 1)) + '</span>' +
        '<span class="feedpost__who">' +
          '<span class="feedpost__nick">' + esc(feed.nick) + (feed.mine ? '<em class="feedpost__me">나</em>' : '') + '</span>' +
          '<span class="feedpost__when">' + esc(formatRelative(feed.createdAt)) + '</span>' +
        '</span>' +
        '<span class="post__cat post__cat--feed">사진 피드</span>' +
      '</div>' +
      feedCarouselHTML(feed, 'card') +
      '<div class="feedpost__body">' +
        '<div class="feedpost__tags">' +
          '<span class="tag tag--pink">' + esc(feed.cafe) + '</span>' +
          (feed.region ? '<span class="tag tag--lav">' + esc(feed.region) + '</span>' : '') +
        '</div>' +
        (feed.caption ? '<p class="feedpost__caption">' + linkifyHashtags(feed.caption) + '</p>' : '') +
      '</div>' +
      '<div class="post__actions">' + feedActionHTML(feed) + '</div>' +
      (open ? feedCommentsBoxHTML(feed) : '') +
    '</article>';
  }

  // 한 게시물에 담을 수 있는 사진 수 (localStorage 용량을 생각해 6장까지)
  var MAX_FEED_PHOTOS = 6;

  function feedPreviewHTML() {
    var imgs = (state.feedDraft.images || []);
    if (!imgs.length) return '<span class="feedform__hint">사진을 고르면 여기에 미리 보입니다</span>';
    return '<div class="feedthumbs">' + imgs.map(function (src, i) {
      return '<span class="feedthumb">' +
        '<img src="' + esc(src) + '" alt="선택한 사진 ' + (i + 1) + '">' +
        (i === 0 ? '<span class="feedthumb__rep">대표</span>' : '') +
        '<button class="feedthumb__rm" type="button" data-feedphoto-rm="' + i + '" aria-label="' + (i + 1) + '번째 사진 빼기">×</button>' +
      '</span>';
    }).join('') + '</div>' +
    '<p class="feedform__hint">' + imgs.length + '장 선택 · 첫 사진이 대표 사진이 되고, 게시물에서 옆으로 넘겨 볼 수 있습니다</p>';
  }

  function renderFeedPreview() {
    var box = $('#feedPreview');
    if (box) box.innerHTML = feedPreviewHTML();
    var picked = state.feedDraft.images || [];
    $$('[data-feedpick]').forEach(function (b) {
      var at = picked.indexOf(b.getAttribute('data-feedpick'));
      b.classList.toggle('is-active', at !== -1);
      b.setAttribute('aria-pressed', at !== -1 ? 'true' : 'false');
      var mark = $('.feedpick__n', b);
      if (at !== -1) {
        if (!mark) { mark = document.createElement('span'); mark.className = 'feedpick__n'; b.appendChild(mark); }
        mark.textContent = String(at + 1);
      } else if (mark) {
        mark.parentNode.removeChild(mark);
      }
    });
  }

  // 고른 사진들을 차례로 줄여 초안에 담습니다 (고른 순서 그대로)
  function addFeedPhotos(files) {
    var draft = state.feedDraft;
    var images = Array.isArray(draft.images) ? draft.images : (draft.images = []);
    var room = MAX_FEED_PHOTOS - images.length;
    if (room <= 0) { toast('사진은 한 게시물에 ' + MAX_FEED_PHOTOS + '장까지 올릴 수 있습니다'); return; }
    var picked = files.filter(function (f) { return /^image\//.test(f.type || ''); }).slice(0, room);
    if (!picked.length) { toast('이미지 파일만 올릴 수 있습니다'); return; }
    if (files.length > room) toast('한 게시물에 ' + MAX_FEED_PHOTOS + '장까지라 ' + room + '장만 담았습니다');

    var nameEl = $('#feedFileName');
    if (nameEl) {
      var names = picked.map(function (f) { return f.name || '사진'; });
      nameEl.textContent = names.join(', ').slice(0, 44);
      var box = nameEl.closest('.filefield');
      if (box) box.classList.add('is-filled');
    }

    var i = 0;
    var failed = 0;
    function next() {
      if (i >= picked.length) {
        if (failed) toast('일부 사진을 읽지 못했습니다');
        renderFeedPreview();
        return;
      }
      var file = picked[i];
      i += 1;
      resizeImageFile(file, function (dataUrl) {
        if (dataUrl && images.length < MAX_FEED_PHOTOS) images.push(dataUrl);
        else failed += 1;
        next();
      });
    }
    next();
  }

  function feedComposeHTML() {
    return '<form class="feedform" id="feedForm" novalidate>' +
      '<div class="field">' +
        '<span class="field__label">내 사진 첨부 <span class="taste__hint">여러 장 가능</span></span>' +
        '<label class="filefield" for="feedFile">' +
          '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="6" width="17" height="13" rx="3"/><circle cx="12" cy="12.5" r="3"/><path d="M16.5 6 15 3.8h-6L7.5 6"/></svg>' +
          '<span class="filefield__text" id="feedFileName">사진 선택 (JPG · PNG)</span>' +
          '<input class="filefield__input" id="feedFile" type="file" accept="image/*" multiple>' +
        '</label>' +
        '<p class="field__hint">한 게시물에 ' + MAX_FEED_PHOTOS + '장까지 · 고른 사진은 600px·JPEG로 줄여 저장됩니다.</p>' +
      '</div>' +
      '<div class="feedform__preview" id="feedPreview">' + feedPreviewHTML() + '</div>' +
      '<p class="feedform__label">기본 감성 사진에서 빠르게 고르기</p>' +
      '<div class="feedpicks" role="group" aria-label="기본 사진 선택 — 누르면 여러 장 담깁니다">' +
        FEED_PICKS.map(function (src) {
          return '<button class="feedpick" type="button" data-feedpick="' + esc(src) + '" aria-pressed="false" aria-label="기본 사진 선택">' +
            '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></button>';
        }).join('') +
      '</div>' +
      '<div class="feedform__row">' +
        '<div class="field feedform__field">' +
          '<label class="field__label" for="feedCafe">카페 이름</label>' +
          '<input class="input" id="feedCafe" maxlength="20" placeholder="예) 모닝브루 성수" autocomplete="off">' +
        '</div>' +
        '<div class="field feedform__field">' +
          '<label class="field__label" for="feedRegion">지역 태그 <span class="taste__hint">선택</span></label>' +
          '<input class="input" id="feedRegion" maxlength="20" placeholder="예) 서울 성동구" autocomplete="off">' +
        '</div>' +
      '</div>' +
      '<div class="field feedform__field">' +
        '<label class="field__label" for="feedCaption">한 줄 기록 <span class="taste__hint">선택</span></label>' +
        '<textarea class="input textarea" id="feedCaption" maxlength="90" rows="2" placeholder="오늘의 카페를 한 줄로 남겨 보세요. #해시태그도 함께 적어 보세요"></textarea>' +
      '</div>' +
      '<p class="formerror" id="feedError" role="alert" hidden></p>' +
      '<div class="modal__actions">' +
        '<button class="btn btn--line" type="button" data-modal-close="1">취소</button>' +
        '<button class="btn btn--solid" type="submit">피드 올리기</button>' +
      '</div>' +
    '</form>';
  }

  function openFeedCompose() {
    if (!state.session) { openAuthModal('피드를 올리려면 로그인이 필요합니다'); return; }
    state.feedDraft = { images: [], cafe: '', region: '', caption: '', error: '' };
    openModal('새 피드 올리기', feedComposeHTML());
    setTimeout(function () {
      var el = $('#feedCafe');
      if (el) el.focus();
    }, 60);
  }

  // 고른 사진을 최대 max px · JPEG quality 로 줄여 DataURL 로 돌려줍니다
  function resizeImage(file, max, quality, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var out = '';
        try { out = canvas.toDataURL('image/jpeg', quality); } catch (err) { out = String(reader.result || ''); }
        done(out);
      };
      img.onerror = function () { done(''); };
      img.src = String(reader.result || '');
    };
    reader.onerror = function () { done(''); };
    reader.readAsDataURL(file);
  }

  // 내 피드 사진은 최대 600px · JPEG 0.75
  function resizeImageFile(file, done) {
    resizeImage(file, 600, 0.75, done);
  }

  function submitFeed() {
    var err = $('#feedError');
    function fail(msg) { if (err) { err.hidden = false; err.textContent = msg; } }
    var cafeEl = $('#feedCafe');
    var regionEl = $('#feedRegion');
    var captionEl = $('#feedCaption');
    var cafe = (cafeEl ? cafeEl.value : '').trim();
    var region = (regionEl ? regionEl.value : '').trim();
    var caption = (captionEl ? captionEl.value : '').trim().slice(0, 90);

    var images = (state.feedDraft.images || []).slice(0, MAX_FEED_PHOTOS);
    if (!images.length) { fail('사진을 한 장 이상 선택해 주세요.'); return; }
    if (cafe.length < 1) { fail('카페 이름을 입력해 주세요.'); return; }

    var id = uid('fd');
    var saved = store.set('feed:' + state.session.id + ':' + id, {
      id: id, userId: state.session.id, nick: state.session.nick, img: images[0], images: images,
      cafe: cafe, region: region, caption: caption, likes: 0, createdAt: new Date().toISOString(), visibility: 'public'
    });
    if (!saved) { fail('사진 용량이 커서 저장하지 못했습니다. 다른 사진으로 시도해 주세요.'); return; }

    closeModal();
    state.myTab = 'feed';
    var feedTags = hashtagsIn(caption);
    toast(feedTags.length ? '피드를 올렸습니다 · #' + feedTags[0] + ' 태그로도 찾을 수 있어요' : '피드를 올렸습니다');
    renderMypage();
  }

  function feedDetailHTML(feed) {
    var cafe = null;
    for (var i = 0; i < CAFES.length; i += 1) if (CAFES[i].name === feed.cafe) cafe = CAFES[i];
    return '<article class="feeddetail">' +
      '<div class="feeddetail__media">' + feedCarouselHTML(feed, 'detail') + '</div>' +
      '<div class="feeddetail__body">' +
        '<div class="feeddetail__writer">' +
          '<span class="feedpost__avatar" aria-hidden="true">' + esc((feed.nick || 'C').slice(0, 1)) + '</span>' +
          '<span class="feeddetail__writer-name">' + esc(feed.nick) + (feed.mine ? '<em class="feedpost__me">나</em>' : '') + '</span>' +
          '<span class="feeddetail__date">' + esc(formatDate(feed.createdAt)) + '</span>' +
        '</div>' +
        '<div class="feeddetail__tags">' +
          '<span class="tag tag--pink">' + esc(feed.cafe) + '</span>' +
          (feed.region ? '<span class="tag tag--lav">' + esc(feed.region) + '</span>' : '') +
        '</div>' +
        (feed.caption ? '<p class="feeddetail__caption">' + linkifyHashtags(feed.caption) + '</p>' : '') +
        '<div class="feeddetail__acts">' + feedActionHTML(feed) + '</div>' +
        '<div class="feeddetail__links">' +
          (cafe ? '<button class="link" type="button" data-open-cafe="' + esc(cafe.id) + '">카페 정보 보기</button>' : '') +
          (feed.mine ? '<button class="link link--muted" type="button" data-feed-del="' + esc(feed.id) + '">피드 삭제</button>' : '') +
        '</div>' +
        feedCommentsBoxHTML(feed) +
      '</div>' +
    '</article>';
  }

  function renderFeedDetail(feedId, keepOpen) {
    var feed = findFeed(feedId);
    if (!feed) return;
    if (keepOpen && isModalOpen()) {
      $('#modalTitle').textContent = feed.mine ? '내 피드' : feed.nick + '님의 피드';
      $('#modalBody').innerHTML = feedDetailHTML(feed);
    } else {
      openModal(feed.mine ? '내 피드' : feed.nick + '님의 피드', feedDetailHTML(feed));
    }
    state.modal.type = 'feed';
    state.feedOpen = feedId;
    $('#modal').classList.add('modal--detail');
  }

  function openFeedDetail(feedId) {
    if (!state.session && !findFeed(feedId)) {
      openAuthModal('피드를 보려면 로그인이 필요합니다');
      return;
    }
    renderFeedDetail(feedId, false);
  }

  function askDeleteFeed(feedId) {
    if (!state.session) return;
    var feed = findFeed(feedId);
    if (!feed || !feed.mine) return;
    openModal('피드 삭제', '<p class="modal__text">이 피드를 삭제합니다. 삭제한 사진과 기록은 되돌릴 수 없습니다.</p>' +
      '<p class="modal__quote">“' + esc(shorten(feed.caption || feed.cafe, 50)) + '”</p>' +
      '<div class="modal__actions">' +
        '<button class="btn btn--line" type="button" data-modal-close="1">취소</button>' +
        '<button class="btn btn--solid" type="button" data-feed-del-confirm="' + esc(feedId) + '">삭제하기</button>' +
      '</div>');
  }

  function deleteFeed(feedId) {
    if (!state.session) return;
    var feed = findFeed(feedId);
    if (!feed || !feed.mine) return;
    store.remove('feed:' + state.session.id + ':' + feedId);
    closeModal();
    state.myTab = 'feed';
    toast('피드를 삭제했습니다');
    renderMypage();
  }

  function myReviews() {
    if (!state.session) return [];
    return myStoredReviews()
      .filter(function (r) { return r.userId === state.session.id; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function myPosts() {
    if (!state.session) return [];
    return myStoredPosts()
      .filter(function (p) { return p.userId === state.session.id; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  // 로그인 화면(비로그인 상태의 마이페이지)
  function authPageHTML(mode) {
    return '' +
      '<div class="authpage">' +
        '<div class="authpage__intro">' +
          '<p class="eyebrow">My page</p>' +
          '<h1 class="authpage__title">마이페이지</h1>' +
          '<p class="authpage__desc">로그인하면 찜한 카페와 내가 쓴 리뷰를 한곳에서 볼 수 있습니다.</p>' +
          '<ul class="authpage__list">' +
            '<li>내 피드에 카페 사진 남기기</li>' +
            '<li>찜한 카페 모아 보기</li>' +
            '<li>내가 쓴 리뷰 · 별점 · 삭제</li>' +
            '<li>커뮤니티에 남긴 글</li>' +
          '</ul>' +
          '<p class="authpage__note">처음이라면 아래 ‘체험 계정’ 버튼으로 아이디 없이 바로 둘러볼 수 있습니다.</p>' +
        '</div>' +
        '<div class="authcard">' +
          '<div class="authtabs" role="tablist" aria-label="로그인 또는 회원가입">' +
            '<button class="authtab' + (mode === 'signup' ? '' : ' is-active') + '" type="button" data-auth-mode="login" data-auth-ctx="page" role="tab" aria-selected="' + (mode === 'signup' ? 'false' : 'true') + '">로그인</button>' +
            '<button class="authtab' + (mode === 'signup' ? ' is-active' : '') + '" type="button" data-auth-mode="signup" data-auth-ctx="page" role="tab" aria-selected="' + (mode === 'signup' ? 'true' : 'false') + '">회원가입</button>' +
          '</div>' +
          socialsHTML() +
          authFormHTML('page', mode) +
          '<div class="authcard__demo">' +
            '<p class="authcard__demo-title">체험 계정으로 바로 로그인</p>' +
            '<p class="authcard__demo-desc">평가용 계정입니다. 아이디 demo · 비밀번호 cafemoa</p>' +
            '<button class="btn btn--line btn--block" type="button" data-demo-login="1">체험 계정으로 시작하기</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderMypage() {
    var root = $('#mypageRoot');
    if (!root) return;

    if (!state.session) {
      root.innerHTML = authPageHTML('login');
      return;
    }

    var favs = myFavoriteCafes();
    var reviews = myReviews();
    var posts = myPosts();
    var initial = (state.session.nick || 'C').slice(0, 1);
    var myPhoto = avatarPhotoOf(state.session);
    var provider = state.session.provider ? socialProviderOf(state.session.provider) : null;
    var providerBadge = provider ? '<span class="profile__provider">' + esc(provider.short) + ' 간편로그인</span>' : '';

    var favHTML = favs.length
      ? '<div class="grid grid--mini">' + favs.map(function (id) {
          var cafe = findCafe(id);
          var s = statsOf(id);
          return '<button class="mini" type="button" data-open-cafe="' + esc(id) + '">' +
            '<span class="mini__photo"><img src="' + esc(cafe.img) + '" alt="" width="160" height="120" loading="lazy" decoding="async"></span>' +
            '<span class="mini__body">' +
              '<span class="mini__name">' + esc(cafe.name) + '</span>' +
              '<span class="mini__meta">' + esc(placeOf(cafe)) + ' · ★ ' + (s.avg ? s.avg.toFixed(1) : '–') + ' · 리뷰 ' + s.count + '</span>' +
            '</span>' +
          '</button>';
        }).join('') + '</div>'
      : '<div class="empty empty--sm">' +
          '<p class="empty__title">아직 찜한 카페가 없습니다</p>' +
          '<p class="empty__desc">카페 카드의 하트를 누르면 여기에 모입니다.</p>' +
          '<button class="btn btn--line btn--sm" type="button" data-view="find">카페 보러 가기</button>' +
        '</div>';

    var reviewHTML = reviews.length
      ? '<div class="rvlist">' + reviews.map(function (r) {
          var cafe = findCafe(r.cafeId);
          return '<article class="rv rv--mine">' +
            '<div class="rv__head">' +
              '<span class="rv__cafe">' + esc(cafe ? cafe.name : '카페') + '</span>' +
              '<span class="rv__stars">' + starsHTML(r.rating) + '<b>' + r.rating.toFixed(1) + '</b></span>' +
              '<span class="rv__date">' + esc(formatDate(r.createdAt)) + '</span>' +
            '</div>' +
            '<p class="rv__text">' + esc(r.text) + '</p>' +
            '<div class="rv__foot">' +
              (r.purpose ? '<span class="rv__purpose">' + esc(r.purpose) + '</span>' : '') +
              '<span class="rv__actions">' +
                (cafe ? '<button class="link" type="button" data-open-cafe="' + esc(cafe.id) + '">카페 보기</button>' : '') +
                '<button class="link link--muted" type="button" data-del-review="' + esc(r.id) + '">삭제</button>' +
              '</span>' +
            '</div>' +
          '</article>';
        }).join('') + '</div>'
      : '<div class="empty empty--sm">' +
          '<p class="empty__title">아직 쓴 리뷰가 없습니다</p>' +
          '<p class="empty__desc">카페 상세에서 별점과 함께 첫 리뷰를 남겨 보세요.</p>' +
        '</div>';

    var postHTML = posts.length
      ? '<div class="rvlist">' + posts.map(function (p) {
          return '<article class="rv rv--mine">' +
            '<div class="rv__head">' +
              '<span class="rv__cafe">' + esc(p.title) + '</span>' +
              '<span class="rv__purpose">' + esc(p.cat) + '</span>' +
              '<span class="rv__date">' + esc(formatDate(p.createdAt)) + '</span>' +
            '</div>' +
            '<p class="rv__text">' + esc(shorten(p.body, 90)) + '</p>' +
          '</article>';
        }).join('') + '</div>'
      : '<div class="empty empty--sm">' +
          '<p class="empty__title">아직 쓴 글이 없습니다</p>' +
          '<p class="empty__desc">커뮤니티에서 첫 이야기를 남겨 보세요.</p>' +
          '<button class="btn btn--line btn--sm" type="button" data-view="community">커뮤니티 가기</button>' +
        '</div>';

    var feeds = myFeeds();
    var myTabs = [
      { key: 'feed', label: '내 피드', n: feeds.length },
      { key: 'fav', label: '찜한 카페', n: favs.length },
      { key: 'review', label: '내가 쓴 리뷰', n: reviews.length },
      { key: 'post', label: '내가 쓴 글', n: posts.length }
    ];
    var activeTab = state.myTab || 'feed';
    var tabFound = false;
    for (var t = 0; t < myTabs.length; t += 1) if (myTabs[t].key === activeTab) tabFound = true;
    if (!tabFound) { activeTab = 'feed'; state.myTab = 'feed'; }

    var tabHTML = '<div class="metabs" role="tablist" aria-label="마이페이지 메뉴">' + myTabs.map(function (tab) {
      var on = tab.key === activeTab;
      return '<button class="metab' + (on ? ' is-active' : '') + '" type="button" role="tab" data-metab="' + tab.key + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
        esc(tab.label) + '<span class="metab__n">' + tab.n + '</span></button>';
    }).join('') + '</div>';

    var feedSection = '<section class="me-sec me-sec--feed">' +
      '<div class="me-sec__head">' +
        '<h2 class="me-sec__title">내 피드 <span class="me-sec__count">' + feeds.length + '</span></h2>' +
        '<button class="btn btn--solid btn--sm" type="button" data-feed-new="1">+ 새 피드 올리기</button>' +
      '</div>' +
      feedGridHTML(feeds) +
    '</section>';

    var favSection = '<section class="me-sec">' +
      '<div class="me-sec__head">' +
        '<h2 class="me-sec__title">찜한 카페 <span class="me-sec__count">' + favs.length + '</span></h2>' +
        '<button class="link link--arrow" type="button" data-view="find">카페 더 보기</button>' +
      '</div>' +
      favHTML +
    '</section>';

    var reviewSection = '<section class="me-sec">' +
      '<div class="me-sec__head">' +
        '<h2 class="me-sec__title">내가 쓴 리뷰 <span class="me-sec__count">' + reviews.length + '</span></h2>' +
      '</div>' +
      reviewHTML +
    '</section>';

    var postSection = '<section class="me-sec">' +
      '<div class="me-sec__head">' +
        '<h2 class="me-sec__title">내가 쓴 글 <span class="me-sec__count">' + posts.length + '</span></h2>' +
      '</div>' +
      postHTML +
    '</section>';

    var panelHTML = activeTab === 'fav' ? favSection
      : activeTab === 'review' ? reviewSection
      : activeTab === 'post' ? postSection
      : feedSection;

    root.innerHTML = '' +
      '<header class="page-head page-head--row">' +
        '<div>' +
          '<p class="eyebrow">My page</p>' +
          '<h1 class="page-head__title">마이페이지</h1>' +
        '</div>' +
        '<div class="page-head__actions">' +
          '<button class="btn btn--line btn--sm" type="button" data-profile-edit="1">프로필 수정</button>' +
          '<button class="btn btn--line btn--sm" type="button" data-logout="1">로그아웃</button>' +
        '</div>' +
      '</header>' +

      '<div class="profile">' +
        '<span class="profile__avatar"' + (myPhoto ? '' : ' aria-hidden="true"') + '>' +
          (myPhoto
            ? '<img src="' + esc(myPhoto) + '" alt="' + esc(state.session.nick) + ' 프로필 사진">'
            : esc(initial)) +
        '</span>' +
        '<div class="profile__main">' +
          '<p class="profile__name">' + esc(state.session.nick) + ' 님' + providerBadge + '</p>' +
          '<p class="profile__meta">@' + esc(state.session.id) + ' · ' + esc(formatDate(state.session.joinedAt || new Date().toISOString())) + ' 시작</p>' +
        '</div>' +
        '<dl class="profile__stats">' +
          '<div><dt>내 피드</dt><dd>' + feeds.length + '</dd></div>' +
          '<div><dt>찜한 카페</dt><dd>' + favs.length + '</dd></div>' +
          '<div><dt>쓴 리뷰</dt><dd>' + reviews.length + '</dd></div>' +
          '<div><dt>쓴 글</dt><dd>' + posts.length + '</dd></div>' +
        '</dl>' +
      '</div>' +

      tabHTML +
      panelHTML;
  }

  /* --- 프로필(개인정보) 수정 ---
     프로필 사진 · 아이디 · 닉네임을 바꾸고 localStorage 에 유지합니다.
     사진은 최대 300px · JPEG 0.78 로 줄인 DataURL, 또는 기본 감성 사진, 또는 기본 이니셜. */

  function avatarPhotoOf(user) {
    return user && user.photo ? String(user.photo) : '';
  }

  function profileEditHTML() {
    var d = state.profileDraft;
    var initial = (d.nick || d.id || 'C').slice(0, 1);
    var picked = d.photo;
    return '<form class="profileform" id="profileForm" novalidate>' +
      '<div class="profileform__photo">' +
        '<span class="profileform__avatar" id="profileAvatar">' +
          (d.photo ? '<img src="' + esc(d.photo) + '" alt="프로필 사진 미리보기">' : esc(initial)) +
        '</span>' +
        '<div class="profileform__photobtns">' +
          '<label class="btn btn--line btn--sm" for="profileFile">내 사진 올리기' +
            '<input class="sr-only" id="profileFile" type="file" accept="image/*">' +
          '</label>' +
          '<button class="link link--muted" type="button" data-profile-photo-reset="1">기본 이니셜로 되돌리기</button>' +
        '</div>' +
      '</div>' +
      '<p class="field__hint">올린 사진은 가로세로 최대 300px·JPEG로 줄여 이 브라우저에 저장됩니다.</p>' +
      '<p class="profileform__label">기본 감성 사진에서 고르기</p>' +
      '<div class="profileform__picks" role="group" aria-label="기본 프로필 사진">' +
        FEED_PICKS.map(function (src) {
          var on = src === picked;
          return '<button class="profileform__pick' + (on ? ' is-active' : '') + '" type="button" data-profile-pick="' + esc(src) + '" aria-pressed="' + on + '" aria-label="기본 프로필 사진 선택">' +
            '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></button>';
        }).join('') +
      '</div>' +
      '<div class="profileform__row">' +
        '<div class="field">' +
          '<label class="field__label" for="profileId">아이디</label>' +
          '<div class="profileform__id"><span class="profileform__at" aria-hidden="true">@</span>' +
            '<input class="input" id="profileId" maxlength="12" value="' + esc(d.id) + '" placeholder="영문·숫자 3~12자" autocomplete="username" spellcheck="false">' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field__label" for="profileNick">닉네임</label>' +
          '<input class="input" id="profileNick" maxlength="10" value="' + esc(d.nick) + '" placeholder="2~10자" autocomplete="nickname">' +
        '</div>' +
      '</div>' +
      '<p class="field__hint">바꾼 아이디·닉네임은 찜한 카페, 내 피드, 리뷰와 게시글에 함께 반영됩니다.</p>' +
      '<p class="formerror" id="profileError" role="alert" hidden></p>' +
      '<div class="modal__actions">' +
        '<button class="btn btn--line" type="button" data-modal-close="1">취소</button>' +
        '<button class="btn btn--solid" type="submit">저장하기</button>' +
      '</div>' +
    '</form>';
  }

  function openProfileEdit() {
    if (!state.session) {
      openAuthModal('로그인 후 프로필을 수정할 수 있습니다');
      return;
    }
    state.profileDraft = {
      photo: avatarPhotoOf(state.session),
      id: state.session.id,
      nick: state.session.nick
    };
    openModal('프로필 수정', profileEditHTML());
    state.modal.type = 'profile';
  }

  // 사진만 바뀔 때는 모달 전체를 다시 그리지 않고 미리보기와 선택 표시만 갱신합니다
  function renderProfilePhoto() {
    var box = $('#profileAvatar');
    var d = state.profileDraft;
    if (box) {
      box.innerHTML = d.photo
        ? '<img src="' + esc(d.photo) + '" alt="프로필 사진 미리보기">'
        : esc((d.nick || d.id || 'C').slice(0, 1));
    }
    $$('[data-profile-pick]').forEach(function (btn) {
      var on = btn.getAttribute('data-profile-pick') === d.photo;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // 아이디를 바꾸면 그 아이디로 저장된 찜·피드·좋아요 키도 새 아이디로 옮깁니다
  function migrateUserData(oldId, newId) {
    if (!oldId || !newId || oldId === newId) return;

    function movePrefix(prefix) {
      store.keys(prefix + oldId + ':').forEach(function (key) {
        var value = store.get(key);
        var suffix = key.slice((prefix + oldId + ':').length);
        store.remove(key);
        if (value !== undefined) store.set(prefix + newId + ':' + suffix, value);
      });
    }
    movePrefix('fav:');
    movePrefix('feed:');

    var seeded = store.get('feedseeded:' + oldId);
    if (seeded) {
      store.remove('feedseeded:' + oldId);
      store.set('feedseeded:' + newId, seeded);
    }

    // 키 마지막 조각이 작성자 아이디인 좋아요 항목
    function remapTail(prefix) {
      store.keys(prefix).forEach(function (key) {
        if (key.length <= oldId.length || key.slice(-(oldId.length + 1)) !== ':' + oldId) return;
        var value = store.get(key);
        store.remove(key);
        store.set(key.slice(0, key.length - oldId.length) + newId, value);
      });
    }
    remapTail('like:');
    remapTail('feedlike:');

    // 항목 안에 userId 가 들어 있는 기록
    ['review:', 'post:', 'feedcomment:', 'comment:', 'chat:', 'dm:'].forEach(function (prefix) {
      store.keys(prefix).forEach(function (key) {
        var item = store.get(key);
        if (!item || item.userId !== oldId) return;
        item.userId = newId;
        store.set(key, item);
      });
    });
  }

  // 닉네임을 바꾸면 내가 남긴 기록의 표시 이름도 함께 바꿉니다
  function updateMyDisplayName(userId, nick) {
    ['feed:', 'post:', 'review:', 'feedcomment:', 'comment:', 'chat:', 'dm:'].forEach(function (prefix) {
      store.keys(prefix).forEach(function (key) {
        var item = store.get(key);
        if (!item || item.userId !== userId || item.nick === nick) return;
        item.nick = nick;
        store.set(key, item);
      });
    });
  }

  function submitProfile() {
    var error = $('#profileError');
    function fail(msg) { if (error) { error.hidden = false; error.textContent = msg; } }
    if (!state.session) { fail('로그인이 풀렸습니다. 다시 로그인해 주세요.'); return; }

    var idEl = $('#profileId');
    var nickEl = $('#profileNick');
    var oldId = state.session.id;
    var newId = (idEl ? idEl.value : '').replace(/\s+/g, '');
    var newNick = (nickEl ? nickEl.value : '').replace(/\s+/g, ' ').trim();

    if (!newId) { fail('아이디를 입력해 주세요.'); return; }
    if (!/^[a-zA-Z0-9_]{3,12}$/.test(newId)) {
      fail('아이디는 공백 없이 영문·숫자 3~12자로 입력해 주세요.');
      return;
    }
    if (newId !== oldId && store.get('user:' + newId)) {
      fail('이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.');
      return;
    }
    if (newNick.length < 2 || newNick.length > 10) {
      fail('닉네임은 2~10자로 입력해 주세요.');
      return;
    }

    var user = store.get('user:' + oldId) || {
      id: oldId, nick: newNick, joinedAt: state.session.joinedAt, provider: state.session.provider || ''
    };
    user.id = newId;
    user.nick = newNick;
    user.photo = state.profileDraft.photo || '';

    if (!store.set('user:' + newId, user)) {
      fail('저장 공간이 부족해 사진을 저장하지 못했습니다. 다른 사진을 선택해 주세요.');
      return;
    }

    migrateUserData(oldId, newId);
    if (newId !== oldId) store.remove('user:' + oldId);
    updateMyDisplayName(newId, newNick);
    saveSession(user);

    closeModal();
    toast('프로필을 저장했습니다');
    renderAll();
    renderMypage();
  }

  function askDeleteReview(reviewId) {
    var review = store.get('review:' + reviewId);
    if (!review) return;
    var cafe = findCafe(review.cafeId);
    state.pendingReviewDelete = reviewId;
    openModal('리뷰 삭제', '' +
      '<p class="modal__text">' + esc(cafe ? cafe.name : '카페') + '에 남긴 리뷰를 삭제합니다. 삭제한 리뷰는 되돌릴 수 없습니다.</p>' +
      '<p class="modal__quote">“' + esc(shorten(review.text, 60)) + '”</p>' +
      '<div class="modal__actions">' +
        '<button class="btn btn--line" type="button" data-modal-close="1">취소</button>' +
        '<button class="btn btn--solid" type="button" data-del-review-confirm="' + esc(reviewId) + '">삭제하기</button>' +
      '</div>');
  }

  function deleteReview(reviewId) {
    store.remove('review:' + reviewId);
    state.pendingReviewDelete = null;
    closeModal();
    toast('리뷰를 삭제했습니다');
    renderMypage();
    renderAll();
    if (state.modal.type === 'cafe') renderCafeDetail(state.modal.cafeId, true);
  }

  /* ==========================================================
     12. 로그인 · 회원가입
     - 아이디/비밀번호 로그인 · 회원가입 · 체험 계정과 함께
       카카오 · 네이버 · Google 간편 로그인을 제공합니다.
       (오프라인 과제용이라 실제 OAuth 대신 체험 프로필로 바로 로그인)
     ========================================================== */

  var SOCIAL_PROVIDERS = [
    { key: 'kakao', label: '카카오로 시작하기', short: '카카오', id: 'kakao_user', nick: '카카오프렌드' },
    { key: 'naver', label: '네이버로 시작하기', short: '네이버', id: 'naver_user', nick: '네이버러버' },
    { key: 'google', label: 'Google로 시작하기', short: 'Google', id: 'google_user', nick: '구글카페러' }
  ];

  function socialProviderOf(key) {
    for (var i = 0; i < SOCIAL_PROVIDERS.length; i += 1) {
      if (SOCIAL_PROVIDERS[i].key === key) return SOCIAL_PROVIDERS[i];
    }
    return null;
  }

  // 브랜드 로고는 인라인 SVG 로 그립니다 (외부 이미지·CDN 없음)
  function socialIcon(key) {
    if (key === 'kakao') {
      return '<svg class="social__ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path fill="#191600" d="M12 4.1c-4.6 0-8.2 2.9-8.2 6.4 0 2.2 1.4 4.2 3.6 5.4-.2.7-.7 2.4-.8 2.8 0 .2 0 .4.3.3.3-.1 2.4-1.6 3.3-2.2.6.1 1.2.1 1.8.1 4.6 0 8.2-2.9 8.2-6.4S16.6 4.1 12 4.1Z"/></svg>';
    }
    if (key === 'naver') {
      return '<svg class="social__ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path fill="#FFFFFF" d="M6.2 5h4.3l5.2 6.9V5h4.1v14h-4.3l-5.2-6.9V19H6.2z"/></svg>';
    }
    return '<svg class="social__ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5Z"/>' +
      '<path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.5 38 47 31.8 47 24.6Z"/>' +
      '<path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2Z"/>' +
      '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48Z"/></svg>';
  }

  function socialsHTML() {
    return '<div class="socials" role="group" aria-label="간편 로그인">' +
      SOCIAL_PROVIDERS.map(function (p) {
        return '<button class="social social--' + p.key + '" type="button" data-social="' + p.key + '">' +
          socialIcon(p.key) + '<span>' + esc(p.label) + '</span></button>';
      }).join('') +
      '</div>' +
      '<p class="socials__divider"><span>또는 아이디로 계속하기</span></p>';
  }

  function socialLogin(key) {
    var provider = socialProviderOf(key);
    if (!provider) return;
    var user = store.get('user:' + provider.id);
    if (!user) {
      user = { id: provider.id, nick: provider.nick, pw: '', provider: key, joinedAt: new Date().toISOString() };
      store.set('user:' + provider.id, user);
    }
    seedFeeds(user.id);
    saveSession(user);
    toast(provider.short + ' 계정으로 로그인했습니다');
    closeModal();
    afterAuth();
  }

  function authFormHTML(ctx, mode) {
    var p = ctx === 'page' ? 'pageAuth' : 'auth';
    var signup = mode === 'signup';
    return '<form class="authform" id="' + p + 'Form" data-mode="' + (signup ? 'signup' : 'login') + '" data-ctx="' + ctx + '" novalidate>' +
      '<div class="field">' +
        '<label class="field__label" for="' + p + 'Id">아이디</label>' +
        '<input class="input" id="' + p + 'Id" name="id" maxlength="12" placeholder="영문·숫자 3~12자" autocomplete="username">' +
      '</div>' +
      '<div class="field">' +
        '<label class="field__label" for="' + p + 'Pw">비밀번호</label>' +
        '<input class="input" id="' + p + 'Pw" name="pw" type="password" maxlength="24" placeholder="4자 이상" autocomplete="' + (signup ? 'new-password' : 'current-password') + '">' +
      '</div>' +
      '<div class="field" data-signup-only' + (signup ? '' : ' hidden') + '>' +
        '<label class="field__label" for="' + p + 'Nick">닉네임</label>' +
        '<input class="input" id="' + p + 'Nick" name="nick" maxlength="10" placeholder="2~10자, 예) 카페러버" autocomplete="nickname">' +
        '<p class="field__hint">닉네임은 리뷰와 게시글에 표시됩니다.</p>' +
      '</div>' +
      '<p class="formerror" id="' + p + 'Error" role="alert" hidden></p>' +
      '<button class="btn btn--solid btn--block" id="' + p + 'Submit" type="submit">' + (signup ? '회원가입하고 시작' : '로그인') + '</button>' +
    '</form>';
  }

  function openAuthModal(title, desc) {
    openModal(title || '로그인', '' +
      '<div class="authbox">' +
        (desc ? '<p class="authbox__desc">' + esc(desc) + '</p>' : '') +
        '<div class="authtabs" role="tablist" aria-label="로그인 또는 회원가입">' +
          '<button class="authtab is-active" type="button" data-auth-mode="login" data-auth-ctx="modal" role="tab" aria-selected="true">로그인</button>' +
          '<button class="authtab" type="button" data-auth-mode="signup" data-auth-ctx="modal" role="tab" aria-selected="false">회원가입</button>' +
        '</div>' +
        socialsHTML() +
        authFormHTML('modal', 'login') +
        '<div class="authbox__demo">' +
          '<p class="authbox__demo-desc">평가용 체험 계정 · demo / cafemoa</p>' +
          '<button class="btn btn--line btn--block btn--sm" type="button" data-demo-login="1">체험 계정으로 시작하기</button>' +
        '</div>' +
      '</div>');

    setTimeout(function () {
      var input = $('#authId');
      if (input) input.focus();
    }, 60);
  }

  function setAuthMode(ctx, mode) {
    var p = ctx === 'page' ? 'pageAuth' : 'auth';
    var form = $('#' + p + 'Form');
    if (!form) return;
    var signup = mode === 'signup';
    form.setAttribute('data-mode', signup ? 'signup' : 'login');

    $$('[data-auth-ctx="' + ctx + '"]').forEach(function (btn) {
      var on = btn.getAttribute('data-auth-mode') === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    $$('[data-signup-only]', form).forEach(function (el) { el.hidden = !signup; });
    var submit = $('#' + p + 'Submit');
    if (submit) submit.textContent = signup ? '회원가입하고 시작' : '로그인';
    var pw = $('#' + p + 'Pw');
    if (pw) pw.setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
    var err = $('#' + p + 'Error');
    if (err) err.hidden = true;
  }

  function saveSession(user) {
    var session = {
      id: user.id,
      nick: user.nick,
      joinedAt: user.joinedAt || new Date().toISOString(),
      provider: user.provider || '',
      photo: user.photo || ''
    };
    store.set('session', session);
    state.session = session;
  }

  function afterAuth() {
    var pending = state.pendingAuth;
    state.pendingAuth = null;
    renderAll();
    renderMypage();
    if (!pending) return;
    setTimeout(function () {
      if (pending.type === 'fav') {
        toggleFavorite(pending.cafeId);
        if (pending.reopen) openCafeDetail(pending.reopen);
      } else if (pending.type === 'like') toggleLike(pending.postId);
      else if (pending.type === 'feedlike') toggleFeedLike(pending.feedId);
      else if (pending.type === 'post') openCompose();
      else if (pending.type === 'chat') {
        state.cTab = 'rooms';
        state.chatRoom = pending.room || state.chatRoom;
        renderCommunity();
        if (pending.text) sendChat(state.chatRoom, pending.text);
      } else if (pending.type === 'dm') {
        openDM(pending.nick);
        if (pending.text) sendDM(pending.nick, pending.text);
      }
      else if (pending.type === 'reopen') openCafeDetail(pending.cafeId);
    }, 120);
  }

  function submitAuth(ctx, form) {
    var p = ctx === 'page' ? 'pageAuth' : 'auth';
    var error = $('#' + p + 'Error');
    function fail(msg) {
      if (error) { error.hidden = false; error.textContent = msg; }
    }
    var mode = form.getAttribute('data-mode') || 'login';
    var idEl = $('#' + p + 'Id');
    var pwEl = $('#' + p + 'Pw');
    var nickEl = $('#' + p + 'Nick');
    var id = (idEl ? idEl.value : '').trim();
    var pw = (pwEl ? pwEl.value : '').trim();
    var nick = (nickEl ? nickEl.value : '').trim();

    if (!/^[a-zA-Z0-9_]{3,12}$/.test(id)) {
      fail('아이디는 영문·숫자 3~12자로 입력해 주세요.');
      return;
    }
    if (pw.length < 4) {
      fail('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }

    var saved = store.get('user:' + id);

    if (mode === 'signup') {
      if (nick.length < 2 || nick.length > 10) {
        fail('닉네임은 2~10자로 입력해 주세요.');
        return;
      }
      if (saved) {
        fail('이미 있는 아이디입니다. 로그인해 주세요.');
        return;
      }
      var user = { id: id, nick: nick, pw: pw, joinedAt: new Date().toISOString() };
      store.set('user:' + id, user);
      saveSession(user);
      toast(nick + '님, 환영합니다');
      closeModal();
      afterAuth();
      return;
    }

    if (!saved) {
      fail('아이디 또는 비밀번호가 맞지 않습니다.');
      return;
    }
    if (saved.pw && saved.pw !== pw) {
      fail('아이디 또는 비밀번호가 맞지 않습니다.');
      return;
    }
    if (!saved.pw) {
      saved.pw = pw;
      store.set('user:' + id, saved);
    }
    saveSession(saved);
    toast(saved.nick + '님, 다시 오셨네요');
    closeModal();
    afterAuth();
  }

  function demoLogin() {
    var user = store.get('user:demo');
    if (!user) {
      user = { id: 'demo', nick: '카페러버', pw: 'cafemoa', joinedAt: new Date().toISOString() };
      store.set('user:demo', user);
    }
    seedFeeds(user.id);
    saveSession(user);
    toast('체험 계정으로 로그인했습니다');
    closeModal();
    afterAuth();
  }

  function logout() {
    store.remove('session');
    state.session = null;
    toast('로그아웃했습니다');
    renderAll();
    renderMypage();
  }

  /* ==========================================================
     13. 모달 · 토스트
     ========================================================== */

  var toastTimer = null;

  function toast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
      setTimeout(function () { el.hidden = true; }, 240);
    }, 2400);
  }

  /* 사진 크게 보기 — 상세 모달 위에 뜨는 사진 판(라이트박스) */
  function openLightbox(src, caption) {
    var box = $('#lightbox');
    if (!box || !src) return;
    $('#lightboxImg').src = src;
    $('#lightboxImg').alt = caption || '사진 크게 보기';
    var cap = $('#lightboxCap');
    if (cap) { cap.textContent = caption || ''; cap.hidden = !caption; }
    box.hidden = false;
    document.body.classList.add('is-locked');
  }

  function closeLightbox() {
    var box = $('#lightbox');
    if (!box || box.hidden) return;
    box.hidden = true;
    $('#lightboxImg').removeAttribute('src');
    if (!isModalOpen()) document.body.classList.remove('is-locked');
  }

  function isLightboxOpen() { var b = $('#lightbox'); return !!(b && !b.hidden); }

  function openModal(title, bodyHTML) {
    var modal = $('#modal');
    state.modal.lastFocus = document.activeElement;
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    modal.classList.remove('modal--detail', 'modal--sources');
    modal.hidden = false;
    document.body.classList.add('is-locked');
    setTimeout(function () {
      var panel = $('#modal .modal__panel');
      if (panel && panel.focus) panel.focus();
    }, 40);
  }

  function closeModal() {
    var modal = $('#modal');
    if (modal.hidden) return;
    modal.hidden = true;
    modal.classList.remove('modal--detail', 'modal--sources');
    $('#modalBody').innerHTML = '';
    document.body.classList.remove('is-locked');
    state.modal.type = '';
    state.modal.cafeId = '';
    state.pendingReviewDelete = null;
    // 상세를 닫으면 다음에 열 때는 소개 사진 첫 장부터 보여 줍니다
    gallery.cafeId = '';
    gallery.index = 0;
    if (state.modal.lastFocus && state.modal.lastFocus.focus) {
      try { state.modal.lastFocus.focus(); } catch (err) { /* 무시 */ }
    }
    state.modal.lastFocus = null;
  }

  function isModalOpen() { return !$('#modal').hidden; }

  /* ==========================================================
     14. 이벤트 연결
     ========================================================== */

  // 클릭 한 곳에서 모든 버튼을 처리합니다.
  document.addEventListener('click', function (e) {
    var target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    // 사진을 밀어 넘긴 직후의 클릭은 상세 열기로 이어지지 않게 합니다
    if (Date.now() < fcClickBlockUntil) { e.preventDefault(); return; }

    // 카페 지도 — 핀 · 권역 클릭 (버튼이 아닌 SVG 요소라 먼저 처리합니다)
    var mapPin = target.closest('[data-map-cafe]');
    if (mapPin) {
      state.mapCafeId = mapPin.getAttribute('data-map-cafe');
      renderMap();
      if (window.matchMedia && window.matchMedia('(max-width: 960px)').matches) {
        var side = $('#mapPreview');
        if (side) setTimeout(function () { side.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
      }
      return;
    }
    var mapArea = target.closest('[data-map-area]');
    if (mapArea) {
      var nextMapArea = mapArea.getAttribute('data-map-area');
      state.area = state.area === nextMapArea ? '' : nextMapArea;
      state.district = '';
      renderFilterChips();
      renderGrid();
      return;
    }

    var btn = target.closest('button, [data-modal-close]');
    if (!btn) return;

    var ds = btn.dataset || {};

    // 사진으로 카페 찾기 — 닫기 · 샘플 체험 · 사진 선택
    if (btn.id === 'photoFindClose' || ds.photoFindClose !== undefined) { closePhotoFind(); return; }
    if (ds.photoSample) { runPhotoSample(ds.photoSample); return; }
    if (btn.id === 'photoSearchBtn') {
      var photoInput = $('#photoSearchInput');
      if (photoInput) photoInput.click();
      return;
    }

    // 닫기
    if (ds.modalClose !== undefined || btn.id === 'modalClose') { closeModal(); return; }

    // 뷰 이동 (+ 필요하면 섹션으로 스크롤)
    if (ds.view) {
      setView(ds.view);
      if (ds.scroll) setTimeout(function () { scrollToSection(ds.scroll); }, 60);
      return;
    }
    if (ds.scroll) { scrollToSection(ds.scroll); return; }

    // 카페 상세
    if (ds.openCafe) { openCafeDetail(ds.openCafe); return; }

    // 사진 출처 전체 보기 (푸터)
    if (ds.photoSources) { openPhotoSources(); return; }

    // 즐겨찾기
    if (ds.fav) { toggleFavorite(ds.fav); return; }

    // 피드 사진 넘기기 (좌우 화살표 · 점 인디케이터)
    if (ds.fcPrev !== undefined) { feedCarouselStep(btn, -1); return; }
    if (ds.fcNext !== undefined) { feedCarouselStep(btn, 1); return; }
    if (ds.fcTo !== undefined) { fcGo(fcRootOf(btn), Number(ds.fcTo), true); return; }

    // 카페 상세 — 소개 사진 갤러리(좌우 화살표 · 썸네일)
    if (ds.galPrev !== undefined) { galleryGo(gallery.index - 1); return; }
    if (ds.galNext !== undefined) { galleryGo(gallery.index + 1); return; }
    if (ds.galTo !== undefined) { galleryGo(Number(ds.galTo)); return; }

    // 조건 검색 필터 — 지역(2단계) · 가격 · 분위기
    if (ds.area) {
      var nextArea = ds.area === '전체' ? '' : ds.area;
      state.area = state.area === nextArea ? '' : nextArea;
      state.district = '';
      renderFilterChips(); renderGrid(); return;
    }
    if (ds.district) {
      state.district = ds.district === '전체' ? '' : ds.district;
      renderFilterChips(); renderGrid(); return;
    }
    if (ds.price) {
      var preset = null;
      for (var pi = 0; pi < PRICE_PRESETS.length; pi += 1) {
        if (PRICE_PRESETS[pi].key === ds.price) preset = PRICE_PRESETS[pi];
      }
      if (preset) {
        // 이미 고른 빠른 선택을 한 번 더 누르면 전체 범위로 되돌립니다
        if (preset.key !== 'all' && state.priceMin === preset.min && state.priceMax === preset.max) {
          setPriceRange(PRICE_RANGE.min, PRICE_RANGE.max);
        } else {
          setPriceRange(preset.min, preset.max);
        }
      }
      renderFilterChips(); renderGrid(); return;
    }
    if (ds.mood) { toggleInList(state.moods, ds.mood); renderFilterChips(); renderGrid(); return; }
    if (ds.menuCat) {
      state.menuCat = (ds.menuCat === '전체' || state.menuCat === ds.menuCat) ? '' : ds.menuCat;
      renderFilterChips(); renderGrid(); return;
    }
    if (ds.tag) { toggleTag(ds.tag); renderFilterChips(); renderGrid(); return; }
    if (ds.hashtag) { searchHashtag(ds.hashtag); return; }

    // 목록 / 지도 보기 전환 · 지도에서 찜한 카페만
    if (ds.findMode) { setFindMode(ds.findMode); return; }
    if (ds.mapFav) { setMapFav(ds.mapFav === 'fav'); return; }

    // 취향 추천 칩
    if (ds.rec) {
      state.rec[ds.rec] = state.rec[ds.rec] === ds.value ? '' : ds.value;
      renderRecChips();
      recommend(false);
      return;
    }

    // 랭킹 기준
    if (ds.ranking) {
      state.rankingMode = ds.ranking;
      renderRanking();
      return;
    }

    // 커뮤니티
    if (ds.ctab) { switchCTab(ds.ctab); return; }
    if (ds.room) { pickRoom(ds.room); return; }
    if (ds.dmOpen) { openDM(ds.dmOpen); return; }
    if (ds.cat) {
      state.communityCat = ds.cat;
      state.boardFilter = ds.cat === 'all' ? 'all' : 'post';
      renderCommunity();
      return;
    }
    if (ds.boardFilter) {
      state.boardFilter = ds.boardFilter;
      if (ds.boardFilter !== 'post') state.communityCat = 'all';
      renderBoard();
      return;
    }
    if (ds.feedLike) { toggleFeedLike(ds.feedLike); return; }
    if (ds.feedShare) { shareFeed(ds.feedShare); return; }
    if (ds.feedComments) {
      var feedOpenId = ds.feedComments;
      if (state.openFeedComments.indexOf(feedOpenId) === -1) state.openFeedComments.push(feedOpenId);
      else state.openFeedComments.splice(state.openFeedComments.indexOf(feedOpenId), 1);
      refreshFeedViews(feedOpenId);
      return;
    }
    if (ds.like) { toggleLike(ds.like); return; }
    if (ds.comments) { toggleInList(state.openComments, ds.comments); renderCommunity(); return; }
    if (ds.more) {
      var pid = ds.more;
      if (state.openComments.indexOf(pid) === -1) state.openComments.push(pid);
      else state.openComments.splice(state.openComments.indexOf(pid), 1);
      renderCommunity();
      return;
    }

    // 리뷰 작성
    if (ds.star) {
      syncReviewText();
      state.reviewDraft.rating = Number(ds.star);
      state.reviewDraft.error = '';
      renderCafeDetail(state.modal.cafeId, true);
      return;
    }
    if (ds.reviewPurpose) {
      syncReviewText();
      state.reviewDraft.purpose = state.reviewDraft.purpose === ds.reviewPurpose ? '' : ds.reviewPurpose;
      renderCafeDetail(state.modal.cafeId, true);
      return;
    }
    if (ds.reviewPhoto !== undefined) {
      syncReviewText();
      applyReviewPhoto(ds.reviewPhoto === state.reviewDraft.photo ? '' : ds.reviewPhoto);
      return;
    }
    if (ds.reviewPhotoClear) { applyReviewPhoto(''); return; }
    if (ds.lightbox) { openLightbox(ds.lightbox, ds.lightboxCap || ''); return; }
    if (ds.lightboxClose !== undefined) { closeLightbox(); return; }
    if (ds.delReviewConfirm) { deleteReview(ds.delReviewConfirm); return; }
    if (ds.delReview) { askDeleteReview(ds.delReview); return; }

    // 로그인 관련
    if (ds.authOpen) {
      var reopenId = (isModalOpen() && state.modal.type === 'cafe' && state.modal.cafeId) ? state.modal.cafeId : '';
      state.pendingAuth = reopenId ? { type: 'reopen', cafeId: reopenId } : null;
      openAuthModal('로그인');
      return;
    }
    if (ds.demoLogin !== undefined) { demoLogin(); return; }
    if (ds.social) { socialLogin(ds.social); return; }

    // 마이페이지 · 내 피드
    if (ds.metab) { state.myTab = ds.metab; renderMypage(); return; }
    if (ds.profileEdit) { openProfileEdit(); return; }
    if (ds.profilePick) { state.profileDraft.photo = ds.profilePick; renderProfilePhoto(); return; }
    if (ds.profilePhotoReset) { state.profileDraft.photo = ''; renderProfilePhoto(); return; }
    if (ds.heroDot !== undefined) { heroGoTo(ds.heroDot); return; }
    if (ds.feedNew) { openFeedCompose(); return; }
    if (ds.feedpick) {
      var picks = state.feedDraft.images || (state.feedDraft.images = []);
      var at = picks.indexOf(ds.feedpick);
      if (at !== -1) picks.splice(at, 1);
      else if (picks.length >= MAX_FEED_PHOTOS) toast('사진은 한 게시물에 ' + MAX_FEED_PHOTOS + '장까지 올릴 수 있습니다');
      else picks.push(ds.feedpick);
      renderFeedPreview();
      return;
    }
    if (ds.feedphotoRm !== undefined) {
      var rmList = state.feedDraft.images || [];
      rmList.splice(Number(ds.feedphotoRm), 1);
      renderFeedPreview();
      return;
    }
    if (ds.feedDelConfirm) { deleteFeed(ds.feedDelConfirm); return; }
    if (ds.feedDel) { askDeleteFeed(ds.feedDel); return; }
    if (ds.feed) { openFeedDetail(ds.feed); return; }
    if (ds.authMode) { setAuthMode(ds.authCtx || 'modal', ds.authMode); return; }
    if (ds.logout) { logout(); return; }
  });

  // 폼 제출
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    // 주의: 폼 안에 name="id" 입력이 있으면 form.id 가 입력 요소를 가리키므로 속성으로 읽습니다.
    var fid = form.getAttribute('id');

    if (fid === 'authForm' || fid === 'pageAuthForm') {
      e.preventDefault();
      submitAuth(form.getAttribute('data-ctx') || 'modal', form);
      return;
    }

    if (fid === 'feedForm') {
      e.preventDefault();
      submitFeed();
      return;
    }

    if (fid === 'profileForm') {
      e.preventDefault();
      submitProfile();
      return;
    }

    if (fid === 'reviewForm') {
      e.preventDefault();
      submitReview();
      return;
    }

    if (fid === 'composeForm') {
      e.preventDefault();
      if (!state.session) { openAuthModal('글을 쓰려면 로그인이 필요합니다'); return; }
      var cat = $('#postCat');
      var title = $('#postTitle');
      var body = $('#postBody');
      var err = $('#composeError');
      var titleVal = title ? title.value.trim() : '';
      var bodyVal = body ? body.value.trim() : '';
      if (titleVal.length < 2) {
        if (err) { err.hidden = false; err.textContent = '제목은 2자 이상 입력해 주세요.'; }
        return;
      }
      if (bodyVal.length < 5) {
        if (err) { err.hidden = false; err.textContent = '내용은 5자 이상 입력해 주세요.'; }
        return;
      }
      var newId = uid('post');
      store.set('post:' + newId, {
        id: newId, cat: cat ? cat.value : '자유', title: titleVal, body: bodyVal,
        nick: state.session.nick, userId: state.session.id,
        likes: 0, createdAt: new Date().toISOString()
      });
      closeModal();
      var postTags = hashtagsIn(titleVal + ' ' + bodyVal);
      toast(postTags.length ? '글을 등록했습니다 · #' + postTags[0] + ' 태그로도 찾을 수 있어요' : '글을 등록했습니다');
      state.communityCat = 'all';
      setView('community');
      renderAll();
      return;
    }

    if (form.hasAttribute('data-comment-form')) {
      e.preventDefault();
      var postId = form.getAttribute('data-comment-form');
      var input = form.querySelector('input[name="comment"]');
      addComment(postId, input ? input.value : '');
      return;
    }

    if (form.hasAttribute('data-feed-comment-form')) {
      e.preventDefault();
      var feedFormId = form.getAttribute('data-feed-comment-form');
      var feedInput = form.querySelector('input[name="feedcomment"]');
      addFeedComment(feedFormId, feedInput ? feedInput.value : '');
      return;
    }

    if (fid === 'chatForm') {
      e.preventDefault();
      var chatInput = $('#chatInput');
      sendChat(state.chatRoom, chatInput ? chatInput.value : '');
      return;
    }

    if (fid === 'dmForm') {
      e.preventDefault();
      var dmInput = $('#dmInput');
      sendDM(state.dmPeer, dmInput ? dmInput.value : '');
      return;
    }
  });

  // 입력 즉시 필터링
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!(el instanceof HTMLElement)) return;
    if (el.id === 'searchInput') {
      state.query = el.value;
      renderFilterChips();
      renderGrid();
    }
    // 분위기 #해시태그 검색창 — 입력 즉시 태그 목록과 결과를 갱신
    if (el.id === 'tagInput') {
      state.tags = parseTags(el.value);
      renderFilterChips();
      renderGrid();
    }
    // 리뷰 작성 중 별점/태그를 눌러도 내용이 날아가지 않도록 초안에 보관
    if (el.id === 'reviewText') {
      state.reviewDraft.text = el.value;
    }
    // 프로필 수정 중 닉네임을 고치면 이니셜 미리보기에서 바로 반영
    if (el.id === 'profileNick') {
      state.profileDraft.nick = el.value.trim();
      if (!state.profileDraft.photo) renderProfilePhoto();
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!(el instanceof HTMLElement)) return;
    if (el.id === 'sortSelect') { state.sort = el.value; renderGrid(); }
    if (el.id === 'photoSearchInput') {
      readPhotoFile(el.files && el.files[0]);
      el.value = ''; // 같은 사진을 다시 골라도 바뀌도록
      return;
    }
    if (el.id === 'communitySort') { state.communitySort = el.value; renderCommunity(); }
    if (el.id === 'feedFile') {
      var files = Array.prototype.slice.call(el.files || []);
      if (!files.length) return;
      addFeedPhotos(files);
      el.value = ''; // 같은 사진을 다시 골라도 담기도록
      return;
    }
    if (el.id === 'reviewPhotoInput') {
      var rfile = el.files && el.files[0];
      readReviewPhoto(rfile);
      el.value = '';
      return;
    }
    if (el.id === 'profileFile') {
      var pfile = el.files && el.files[0];
      if (!pfile) return;
      if (!/^image\//.test(pfile.type)) { toast('이미지 파일만 올릴 수 있습니다'); return; }
      resizeImage(pfile, 300, 0.78, function (dataUrl) {
        if (!dataUrl) { toast('이미지를 읽지 못했습니다'); return; }
        state.profileDraft.photo = dataUrl;
        renderProfilePhoto();
      });
    }
  });

  // 초기화 버튼들
  document.addEventListener('click', function (e) {
    var el = e.target instanceof Element ? e.target : null;
    if (!el) return;

    if (el.closest('#resetFilters') || el.closest('#emptyReset')) {
      state.query = '';
      state.area = '';
      state.district = '';
      state.priceMin = PRICE_RANGE.min;
      state.priceMax = PRICE_RANGE.max;
      state.moods = [];
      state.menuCat = '';
      state.tags = [];
      state.sort = 'recommend';
      var si = $('#searchInput'); if (si) si.value = '';
      var ti = $('#tagInput'); if (ti) ti.value = '';
      var ss = $('#sortSelect'); if (ss) ss.value = 'recommend';
      renderFilterChips();
      renderGrid();
      return;
    }
    if (el.closest('#clearSearch')) {
      state.query = '';
      var a = $('#searchInput'); if (a) a.value = '';
      renderFilterChips();
      renderGrid();
      return;
    }
    if (el.closest('#clearTags')) {
      state.tags = [];
      syncTagInput();
      renderFilterChips();
      renderGrid();
      return;
    }
    if (el.closest('#writePostBtn')) { openCompose(); return; }
    if (el.closest('#recReset')) {
      state.rec = { purpose: '', mood: '', companion: '' };
      renderRecChips();
      $('#recEmpty').hidden = false;
      $('#recResultBox').hidden = true;
      return;
    }
  });

  // ESC 로 모달 닫기 + 모달 안 포커스 가두기
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isLightboxOpen()) { e.preventDefault(); closeLightbox(); return; }
    if (!isModalOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    // 카페 상세의 소개 사진을 키보드 좌우 키로도 넘깁니다 (리뷰 입력 중에는 그대로 둡니다)
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && $('#detailGallery')) {
      var active = document.activeElement;
      var typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
      if (!typing) {
        e.preventDefault();
        galleryGo(gallery.index + (e.key === 'ArrowRight' ? 1 : -1));
        return;
      }
    }
    // 피드 상세의 사진도 키보드 좌우 키로 넘깁니다
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var fcRoot = $('#modal [data-fc]');
      var fcActive = document.activeElement;
      var fcTyping = fcActive && (fcActive.tagName === 'INPUT' || fcActive.tagName === 'TEXTAREA' || fcActive.isContentEditable);
      if (fcRoot && !fcTyping && (Number(fcRoot.getAttribute('data-count')) || 0) > 1) {
        e.preventDefault();
        fcGo(fcRoot, (Number(fcRoot.getAttribute('data-index')) || 0) + (e.key === 'ArrowRight' ? 1 : -1), true);
        return;
      }
    }
    if (e.key === 'Tab') {
      var focusables = $$('#modal button, #modal input, #modal select, #modal textarea, #modal a[href]')
        .filter(function (node) { return !node.disabled && node.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ==========================================================
     15. 초기 실행
     ========================================================== */

  function renderAccount() {
    var btn = $('#accountBtn');
    if (!btn) return;
    if (state.session) {
      var name = state.session.nick + ' 님';
      var photo = avatarPhotoOf(state.session);
      btn.classList.add('is-in');
      btn.setAttribute('aria-label', name + '의 마이페이지');
      // 프로필 사진이 있으면 아이콘 대신 미니 원형 사진을 보여 줍니다
      btn.innerHTML = (photo
        ? '<img class="gnb__avatar" src="' + esc(photo) + '" alt="" loading="lazy" decoding="async">'
        : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20.2c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>') +
        '<span id="accountLabel">' + esc(name) + '</span>';
    } else {      btn.classList.remove('is-in');
      btn.setAttribute('aria-label', '로그인 또는 회원가입');
      btn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20.2c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/></svg>' +
        '<span id="accountLabel">로그인</span>';
    }
  }

  function renderAll() {
    renderAccount();
    renderStats();
    renderFilterChips();
    renderGrid();
    renderRecChips();
    renderRanking();
    if (state.rec.purpose) recommend(false);
    if (state.view === 'community') renderCommunity();
    if (state.view === 'mypage') renderMypage();
  }

  function init() {
    var session = store.get('session');
    if (session && session.id && session.nick) state.session = session;
    // 다시 열었을 때도 시드 피드가 최신 모양(같은 카페 사진 묶음)인지 한 번 확인합니다
    if (state.session) seedFeeds(state.session.id);

    bindPriceRange();
    renderAll();
    initHeroSlides();

    var authBtn = $('#accountBtn');
    if (authBtn) {
      authBtn.addEventListener('click', function () {
        if (state.session) setView('mypage');
        else openAuthModal('로그인');
      });
    }

    setView('home', { scroll: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
