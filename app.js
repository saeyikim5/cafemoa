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
        { key: '대전', sub: '둔산·은행동·대흥·도안' },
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
      id: 'c11',
      name: '눕카페 & 피자펍',
      area: '서울',
      district: '용산구',
      region: '한남',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-11.jpg',
      purposes: ["insta", "rest"],
      moods: ["terrace", "modern"],
      companions: ["duo", "group"],
      tags: ["남산타워 뷰", "루프탑 썬베드", "500평 대형"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": true, "pet": false},
      hours: '11:30 - 23:50',
      addr: '서울 용산구 신흥로26길 20 해방타워 5층',
      sig: '아메리카노',
      phone: '02-790-0789',
      oneline: '누워서 남산타워를 보는 해방촌 루프탑',
      desc: '해방촌 언덕 위 5층을 쓰는 대형 카페 겸 피자펍이에요. 빈백에 누워 통창 너머 남산타워를 보고, 옥상에는 스윙베드와 썬베드가 있습니다. 밤 12시 가까이 열어요.',
      favs: 95
    },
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
      id: 'c35',
      name: '카페감자밭',
      area: '강원',
      district: '춘천·원주',
      region: '춘천',
      price: 4800,
      priceLabel: '아메리카노',
      img: 'assets/cafe-35.jpg',
      purposes: ["insta", "rest"],
      moods: ["sunlit", "wood"],
      companions: ["duo", "group"],
      tags: ["감자빵", "넓은 정원", "주차 편함"],
      amenities: {"outlet": false, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": false, "pet": false},
      hours: '10:00 - 20:00',
      addr: '강원특별자치도 춘천시 신북읍 신샘밭로 674',
      sig: '감자빵',
      phone: '1566-3756',
      oneline: '줄 서서 사는 감자빵, 춘천 대형 베이커리 카페',
      desc: '춘천 신북읍에 넓게 자리한 베이커리 카페예요. 포슬포슬한 감자가 든 감자빵이 대표 메뉴로, 오후에는 품절되기 일쑤입니다. 정원과 야외 테이블이 넓어요.',
      favs: 1330
    },
    {
      id: 'c55',
      name: '어스17',
      area: '강원',
      district: '춘천·원주',
      region: '춘천',
      price: 6500,
      priceLabel: '아메리카노',
      img: 'assets/visit-10.jpg',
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
      id: 'c36',
      name: '전망',
      area: '전라권',
      district: '전주',
      region: '한옥마을',
      price: 6000,
      priceLabel: '아메리카노',
      img: 'assets/cafe-36.jpg',
      purposes: ["insta", "rest"],
      moods: ["hanok", "terrace"],
      companions: ["duo", "group"],
      tags: ["한옥마을 뷰", "4·5층 루프탑", "늦게까지"],
      amenities: {"outlet": true, "wifi": true, "bigtable": true, "quiet": false, "terrace": true, "latenight": true, "pet": false},
      hours: '09:00 - 23:00',
      addr: '전북특별자치도 전주시 완산구 한지길 89',
      sig: '아메리카노',
      phone: '063-232-6106',
      oneline: '한옥마을 기와지붕이 한눈에 내려다보이는 카페',
      desc: '전주한옥마을 라한호텔 옆 건물 4~5층을 쓰는 카페예요. 창가와 루프탑에서 한옥마을 지붕이 전부 내려다보이고, 밤 11시까지 열어 야경을 보기 좋습니다.',
      favs: 520
    },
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
    }
  ];

  /* --- 카페 사진 출처 (assets/photo-sources.txt 기준 · 2026년 12월 11일 확인) ---
     직접 방문해 찍은 사진(assets/visit-01~10.jpg) 9곳은 '직접 촬영',
     나머지 37곳은 카카오맵 · 네이버 블로그 · 티스토리 블로그에 공개된 매장 사진입니다.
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
    'cafe-11.jpg': { place: 'NOOP PIZZA', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/5A400D9EE15242C1824E77D866F2AE23' },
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
    'cafe-35.jpg': { place: '카페감자밭 본점', site: '카카오맵', url: 'http://t1.kakaocdn.net/mystore/F1C80D6DB2BD4DA1A9CFD84CD8B20724' },
    'cafe-30.jpg': { place: '고은당', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/81b53f1c9b6290484a2f03c18156a06a8005f9b1' },
    'cafe-32.jpg': { place: '온더기와', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/14bd027a076eea40046b1c649aeb62a857e0983b' },
    'cafe-36.jpg': { place: '전망', site: '카카오맵', url: 'http://t1.kakaocdn.net/local/kakaomapPhoto/review/f500ecfe5d02b5b29cd937f125f12713f1ac5545' },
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
    c11: { moods: ["terrace", "modern"], companions: ["duo", "group"] },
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
    c35: { moods: ["sunlit", "wood"], companions: ["duo", "group"] },
    c55: { moods: ["ocean", "sunlit"], companions: ["solo", "duo", "group"] },
    c51: { moods: ["modern", "sunlit"], companions: ["duo"] },
    c52: { moods: ["vintage", "europe"], companions: ["duo", "group"] },
    c53: { moods: ["wood", "vintage"], companions: ["duo"] },
    c54: { moods: ["modern", "quiet"], companions: ["duo", "group"] },
    c30: { moods: ["hanok", "quiet"], companions: ["solo", "duo"] },
    c32: { moods: ["hanok", "sunlit"], companions: ["duo", "group"] },
    c36: { moods: ["hanok", "terrace"], companions: ["duo", "group"] },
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
    c11: [{ name: '아메리카노', price: 6000, photo: 'americano' }, { name: '스무디·에이드', price: 8500, photo: 'ade' }, { name: '치즈마니아 피자', price: 21500, photo: 'brunch' }, { name: '수제 레몬에이드', price: 8000, photo: 'ade' }, { name: '브런치 플레이트', price: 18000, photo: 'brunch' }],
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
    c35: [{ name: '감자빵', price: 3300, photo: 'saltbread' }, { name: '아메리카노', price: 4800, photo: 'americano' }, { name: '치즈감자빵', price: 3800, photo: 'saltbread' }, { name: '감자라떼', price: 6000, photo: 'latte' }, { name: '감자 수프', price: 8000, photo: 'brunch' }, { name: '감자 케이크', price: 6500, photo: 'cake' }],
    c55: [{ name: '어스17 아인슈페너', price: 7500, photo: 'latte' }, { name: '어스17 말차 아인슈페너', price: 8000, photo: 'matcha' }, { name: '딸기라떼', price: 8000, photo: 'latte' }, { name: '아메리카노', price: 6500, photo: 'americano' }, { name: '치즈케이크', price: 8000, photo: 'cheesecake' }],
    c51: [{ name: '꿈돌이 크이케', price: 13500, photo: 'cake' }, { name: '여름말랑소다', price: 7900, photo: 'ade' }, { name: '미뉴브커피', price: 7000, photo: 'americano' }, { name: '아이스 아메리카노', price: 5000, photo: 'americano' }, { name: '딸기 라떼', price: 7500, photo: 'latte' }, { name: '케이크', price: 8500, photo: 'cake' }],
    c52: [{ name: '메론파르페', price: 10900, photo: 'parfait' }, { name: '뉴 젤리소다', price: 7000, photo: 'ade' }, { name: '메론소다', price: 6000, photo: 'ade' }, { name: '바나나스플릿', price: 8500, photo: 'parfait' }, { name: '아메리카노', price: 5000, photo: 'americano' }, { name: '생크림 케이크', price: 8000, photo: 'cake' }],
    c53: [{ name: '꿈돌이과일파르페', price: 9500, photo: 'parfait' }, { name: '꿈돌이코코아밤', price: 7500, photo: 'cake' }, { name: '카페라떼', price: 5000, photo: 'latte' }, { name: '레몬파이', price: 6500, photo: 'cake' }, { name: '아메리카노', price: 4500, photo: 'americano' }, { name: '치즈케이크', price: 6500, photo: 'cheesecake' }],
    c54: [{ name: '딸기 빙수', price: 13000, photo: 'bingsu' }, { name: '바스크 치즈케이크', price: 7000, photo: 'cheesecake' }, { name: '카페라떼', price: 4000, photo: 'latte' }, { name: '아메리카노', price: 3000, photo: 'americano' }, { name: '딸기 라떼', price: 6500, photo: 'latte' }, { name: '크로아상', price: 4500, photo: 'croissant' }],
    c30: [{ name: '드립커피', price: 5900, photo: 'americano' }, { name: '대추차', price: 7500, photo: 'tea' }, { name: '쌍화탕', price: 7500, photo: 'tea' }, { name: '옛날 쑥절미 와플', price: 8900, photo: 'cake' }, { name: '아메리카노', price: 5500, photo: 'americano' }, { name: '인절미 케이크', price: 8000, photo: 'cake' }],
    c32: [{ name: '쌍화차', price: 8000, photo: 'tea' }, { name: '아메리카노', price: 6000, photo: 'americano' }, { name: '에그베네딕트', price: 19000, photo: 'brunch' }, { name: '버섯 리조또', price: 23000, photo: 'brunch' }, { name: '대추차', price: 7000, photo: 'tea' }, { name: '크로아상', price: 6000, photo: 'croissant' }],
    c36: [{ name: '아메리카노', price: 6000, photo: 'americano' }, { name: '카페라떼', price: 6500, photo: 'latte' }, { name: '라떼(녹차·오곡·흑임자)', price: 7500, photo: 'matcha' }, { name: '차(레몬·자몽·유자)', price: 6500, photo: 'tea' }, { name: '수제 케이크', price: 7000, photo: 'cake' }, { name: '크루아상', price: 5000, photo: 'croissant' }],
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
    c11: ['커피', '차', '디저트'],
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
    c35: ['커피', '디저트', '베이커리'],
    c55: ['커피', '차', '디저트'],
    c51: ['커피', '차', '디저트'],
    c52: ['커피', '디저트'],
    c53: ['커피', '디저트'],
    c54: ['커피', '베이커리', '디저트'],
    c30: ['커피', '차', '디저트'],
    c32: ['커피', '차', '디저트'],
    c36: ['커피', '차', '디저트', '베이커리'],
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

  /* 메뉴 사진 — 위키미디어 공용에서 내려받아 640×640으로 줄인 공용 사진 16장 */
  var MENU_PHOTOS = {
    americano: 'assets/menu-americano.jpg',
    latte: 'assets/menu-latte.jpg',
    matcha: 'assets/menu-matcha.jpg',
    ade: 'assets/menu-ade.jpg',
    tea: 'assets/menu-tea.jpg',
    croissant: 'assets/menu-croissant.jpg',
    saltbread: 'assets/menu-saltbread.jpg',
    cake: 'assets/menu-cake.jpg',
    cheesecake: 'assets/menu-cheesecake.jpg',
    parfait: 'assets/menu-parfait.jpg',
    pudding: 'assets/menu-pudding.jpg',
    cookie: 'assets/menu-cookie.jpg',
    bingsu: 'assets/menu-bingsu.jpg',
    brunch: 'assets/menu-brunch.jpg',
    milktea: 'assets/menu-milktea.jpg',
    smoothie: 'assets/menu-smoothie.jpg'
  };

  /* 메뉴 사진 출처 — 위키미디어 공용(Wikimedia Commons) 파일, 2026년 12월 11일 확인 */
  var MENU_SOURCES = {
    americano: { label: '아메리카노', file: 'menu-americano.jpg', fileTitle: 'A cup of Americano in Lano Coffee (Palembang, SS).jpg', license: 'CC BY-SA 4.0', artist: 'Firzafp', url: 'https://commons.wikimedia.org/wiki/File:A_cup_of_Americano_in_Lano_Coffee_(Palembang,_SS).jpg' },
    latte: { label: '카페라떼', file: 'menu-latte.jpg', fileTitle: 'Caffe Latte cup.jpg', license: 'CC BY-SA 4.0', artist: 'Maksym Kozlenko', url: 'https://commons.wikimedia.org/wiki/File:Caffe_Latte_cup.jpg' },
    matcha: { label: '말차·녹차 라떼', file: 'menu-matcha.jpg', fileTitle: 'Matcha tea latte with rosetta latte art.jpg', license: 'CC BY-SA 4.0', artist: 'Irvan Ary Maulana', url: 'https://commons.wikimedia.org/wiki/File:Matcha_tea_latte_with_rosetta_latte_art.jpg' },
    ade: { label: '에이드', file: 'menu-ade.jpg', fileTitle: 'Basil lemonade (3609257528).jpg', license: 'CC BY-SA 2.0', artist: 'dana robinson from los angeles, ca, usa', url: 'https://commons.wikimedia.org/wiki/File:Basil_lemonade_(3609257528).jpg' },
    tea: { label: '홍차', file: 'menu-tea.jpg', fileTitle: 'Nice Cup of Black Tea.jpg', license: 'CC BY-SA 3.0', artist: 'Vanderdecken 외', url: 'https://commons.wikimedia.org/wiki/File:Nice_Cup_of_Black_Tea.jpg' },
    croissant: { label: '크루아상', file: 'menu-croissant.jpg', fileTitle: 'PLAIN CROISSANT.jpg', license: 'CC BY-SA 4.0', artist: 'DromoTetteh', url: 'https://commons.wikimedia.org/wiki/File:PLAIN_CROISSANT.jpg' },
    saltbread: { label: '소금빵·롤빵', file: 'menu-saltbread.jpg', fileTitle: 'Basket of rolls.jpg', license: 'Public domain', artist: 'Daniel Sone (Photographer)', url: 'https://commons.wikimedia.org/wiki/File:Basket_of_rolls.jpg' },
    cake: { label: '케이크', file: 'menu-cake.jpg', fileTitle: 'Strawberry cream cake - Rawlab 2025-08-31.jpg', license: 'CC0', artist: 'Andy Li', url: 'https://commons.wikimedia.org/wiki/File:Strawberry_cream_cake_-_Rawlab_2025-08-31.jpg' },
    cheesecake: { label: '치즈케이크', file: 'menu-cheesecake.jpg', fileTitle: 'Chestnut Basque Cheesecake - MOGUMOGU 2024-11-02.jpg', license: 'CC0', artist: 'Andy Li', url: 'https://commons.wikimedia.org/wiki/File:Chestnut_Basque_Cheesecake_-_MOGUMOGU_2024-11-02.jpg' },
    parfait: { label: '파르페·아이스크림', file: 'menu-parfait.jpg', fileTitle: 'Ice cream (9050893671).jpg', license: 'CC BY 2.0', artist: 'jonsson from Göteborg, Sweden', url: 'https://commons.wikimedia.org/wiki/File:Ice_cream_(9050893671).jpg' },
    pudding: { label: '푸딩', file: 'menu-pudding.jpg', fileTitle: 'Crème Caramel (Caramel Custard).jpg', license: 'CC BY-SA 4.0', artist: 'Donvikro', url: 'https://commons.wikimedia.org/wiki/File:Cr%C3%A8me_Caramel_(Caramel_Custard).jpg' },
    cookie: { label: '쿠키·휘낭시에', file: 'menu-cookie.jpg', fileTitle: 'Seven maple leaf cookies on a plate.jpg', license: 'CC BY-SA 4.0', artist: 'Hannah Clover', url: 'https://commons.wikimedia.org/wiki/File:Seven_maple_leaf_cookies_on_a_plate.jpg' },
    bingsu: { label: '빙수', file: 'menu-bingsu.jpg', fileTitle: 'Patbingsu.jpg', license: 'CC BY-SA 2.0 kr', artist: '국립국어원', url: 'https://commons.wikimedia.org/wiki/File:Patbingsu.jpg' },
    brunch: { label: '브런치', file: 'menu-brunch.jpg', fileTitle: 'Avocado & Scrambled Egg Toast Duo.jpg', license: 'CC BY-SA 4.0', artist: 'Sannidhishetty', url: 'https://commons.wikimedia.org/wiki/File:Avocado_%26_Scrambled_Egg_Toast_Duo.jpg' },
    milktea: { label: '밀크티', file: 'menu-milktea.jpg', fileTitle: 'Cup of Milk Tea.jpg', license: 'CC BY-SA 4.0', artist: 'Gaurav Dhwaj Khadka', url: 'https://commons.wikimedia.org/wiki/File:Cup_of_Milk_Tea.jpg' },
    smoothie: { label: '스무디', file: 'menu-smoothie.jpg', fileTitle: 'Glass of strawberry smoothie (6828826294).jpg', license: 'CC BY 2.0', artist: 'woodleywonderworks', url: 'https://commons.wikimedia.org/wiki/File:Glass_of_strawberry_smoothie_(6828826294).jpg' },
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
    { id: 'r38', cafeId: 'c11', nick: '인스타감성', rating: 5, purpose: '감성샷', text: '한남에서 사진 찍으러 가기 좋았습니다. 아메리카노도 깔끔하고 남산타워 뷰도 그대로였어요. #감성샷 #모던', createdAt: '2026-11-25T15:34:00' },
    { id: 'r39', cafeId: 'c11', nick: '커피콩', rating: 5, purpose: '감성샷', text: '아메리카노 마시러 다시 들렀어요. 사진 찍으러 가기 좋았습니다. 호가든 생맥주도 함께 시켜 봤는데 무난했습니다.', createdAt: '2026-11-25T15:34:00' },
    { id: 'r40', cafeId: 'c11', nick: '달콤한하루', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 남산타워 뷰는 여전했고 아메리카노 맛도 그대로였습니다. #감성샷 #모던', createdAt: '2026-11-25T15:34:00' },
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
    { id: 'r78', cafeId: 'c35', nick: '주말나들이', rating: 5, purpose: '감성샷', text: '감자빵가 좋았어요. 감자빵이 분위기를 만들어 줘서 춘천에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #햇살맛집 #감성샷', createdAt: '2026-11-21T11:08:00' },
    { id: 'r79', cafeId: 'c35', nick: '필름러버', rating: 4, purpose: '감성샷', text: '처음엔 감자빵 때문에 갔는데, 치즈감자빵가 생각보다 좋았습니다. 다만 콘센트가 적어 노트북 작업은 어려울 수 있어요.', createdAt: '2026-11-21T11:08:00' },
    { id: 'r80', cafeId: 'c35', nick: '빈티지러버', rating: 4, purpose: '감성샷', text: '주말에 다시 다녀왔는데 감자빵는 여전했고 감자빵 맛도 그대로였습니다. #감성샷 #우드톤', createdAt: '2026-11-21T11:08:00' },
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
    { id: 'r97', cafeId: 'c36', nick: '필름러버', rating: 5, purpose: '감성샷', text: '아메리카노가 좋았어요. 한옥마을 뷰가 분위기를 만들어 줘서 한옥마을에 올 때마다 들르는데, 이른 시간에 가면 자리가 넉넉합니다. #한옥카페 #감성샷', createdAt: '2026-11-20T10:36:00' },
    { id: 'r98', cafeId: 'c36', nick: '빈티지러버', rating: 4, purpose: '감성샷', text: '한옥마을 골목에 있어 찾기 쉽고, 사진 찍으러 가기 좋았습니다. 카페라떼도 괜찮았는데 주말 오후에는 사람이 많아요.', createdAt: '2026-11-20T10:36:00' },
    { id: 'r99', cafeId: 'c36', nick: '말차한잔', rating: 5, purpose: '감성샷', text: '주말에 다시 다녀왔는데 한옥마을 뷰는 여전했고 아메리카노 맛도 그대로였습니다. #감성샷 #테라스', createdAt: '2026-11-20T10:36:00' },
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
    { id: 'r129', cafeId: 'c46', nick: '커피콩', rating: 4, purpose: '휴식', text: '주말에 다시 다녀왔는데 성산일출봉 뷰는 여전했고 아메리카노 맛도 그대로였습니다. #휴식 #모던', createdAt: '2026-11-21T11:26:00' }
  ];

  /* --- 사진 리뷰 · 예시 리뷰 일부에 카페 사진과 메뉴 사진을 붙입니다 (과제용 가상 데이터) ---
     첫 리뷰에는 카페 사진(카드·상세와 같은 매장 사진), 두 번째 리뷰에는 대표 메뉴 사진을 붙여
     리뷰 목록에서 사진이 붙은 후기와 글만 있는 후기가 섞여 보이게 했습니다. */
  (function attachReviewPhotos() {
    var seen = {};
    SEED_REVIEWS.forEach(function (r) {
      var cafe = findCafe(r.cafeId);
      if (!cafe) return;
      var n = seen[r.cafeId] || 0;
      seen[r.cafeId] = n + 1;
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
      body: '대전 도안동 카페 데오가 자정까지 해서 다행이었어요. 해방촌 눕카페도 12시 가까이 열어서 늦게까지 작업하기 좋습니다. 다른 동네에도 늦게까지 하는 곳 있으면 공유 부탁드려요.'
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

  var state = {
    view: 'home',
    // 카페 찾기(조건 검색) 상태 — 지역은 권역(area) → 세부 지역(district) 2단계
    query: '',
    area: '',
    district: '',
    prices: [],
    moods: [],
    menuCat: '',
    tags: [],
    sort: 'recommend',
    // 목록 보기 / 지도 보기 · 지도에서 찜한 카페만 보기 · 지도에서 고른 카페
    findMode: 'list',
    mapFav: false,
    mapCafeId: '',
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
    feedDraft: { img: '', cafe: '', region: '', caption: '', error: '' },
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
      if (!f.img || seen[f.img]) return;
      seen[f.img] = true;
      out.push({
        img: f.img,
        alt: (f.cafe ? f.cafe + ' · ' : '') + (f.caption || '카페 풍경 사진')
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

    var html = PRICE_BANDS.map(function (b) {
      var n = CAFES.filter(function (c) { return b.test(c.price); }).length;
      var on = state.prices.indexOf(b.key) !== -1;
      return '<button class="chip' + (on ? ' is-active' : '') + '" type="button" data-price="' + esc(b.key) + '" aria-pressed="' + on + '">' +
        esc(b.label) + '<span class="chip__count">' + n + '</span></button>';
    }).join('');
    $('#priceChips').innerHTML = html;

    html = MOODS.map(function (m) {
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
      if (state.prices.length && state.prices.indexOf(priceBandOf(cafe.price).key) === -1) return false;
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
    state.prices.forEach(function (p) {
      PRICE_BANDS.forEach(function (b) { if (b.key === p) bits.push(b.short); });
    });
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

  // 푸터 '사진 출처 보기' — 46곳 전체 출처(직접 촬영 9곳 + 외부 출처 37곳)를 모달로 보여 줍니다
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
        '<p class="srclist__groupnote">카페 상세의 메뉴 사진으로 쓰는 공용 사진 16장입니다. 위키미디어 공용의 자유 이용 라이선스(CC0 · CC BY · CC BY-SA) 사진을 640×640으로 줄여 사용했고, 아래에 파일명과 라이선스, 원본 주소를 적었습니다.</p>' +
        '<ul class="srclist__ul">' + menuHTML + '</ul>' +
      '</section>' +
    '</div>';

    openModal('사진 출처 전체 보기 (' + total + '곳)', html);
    $('#modal').classList.add('modal--sources');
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
        '<div class="detail__hero">' +
          '<img src="' + esc(cafe.img) + '" alt="' + esc(cafe.name) + ' 매장 사진" width="900" height="500">' +
          '<span class="detail__region">' + esc(placeOf(cafe)) + '</span>' +
          '<button class="fav fav--lg' + (favOn ? ' is-on' : '') + '" type="button" data-fav="' + esc(cafe.id) + '" aria-pressed="' + favOn + '" aria-label="' + esc(cafe.name) + ' 즐겨찾기">' + heartIcon() + '</button>' +
        '</div>' +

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
     3열 정사각형 썸네일 · 사진 업로드는 600px JPEG 0.75 로 줄여 저장 · localStorage 유지 */
  var FEED_SEEDS = [
    { id: 'seed-1', img: 'assets/visit-01.jpg', cafe: '헬로키티 애플 카페', region: '서울 중구 명동', caption: '명동 들렀다가 키티 케이크. 귀여워서 못 먹을 뻔.', likes: 142, createdAt: '2026-12-08T15:20:00' },
    { id: 'seed-2', img: 'assets/visit-03.jpg', cafe: '더 티 캐디', region: '서울 마포구 연남', caption: '3단 트레이 애프터눈티. 오이 샌드위치가 제일 맛있었다.', likes: 118, createdAt: '2026-12-07T11:40:00' },
    { id: 'seed-3', img: 'assets/visit-05.jpg', cafe: '미뉴브', region: '대전 중구 대흥', caption: '꿈돌이 크레이프 케이크. 자르기 전에 사진부터.', likes: 96, createdAt: '2026-12-06T13:10:00' },
    { id: 'seed-4', img: 'assets/visit-08.jpg', cafe: '로크하우스', region: '대전 중구 은행동', caption: '꿈돌이과일파르페는 과일이 진짜 산처럼 올라간다.', likes: 131, createdAt: '2026-12-05T18:05:00' },
    { id: 'seed-5', img: 'assets/visit-10.jpg', cafe: '어스17', region: '강원 춘천', caption: '소양강 보면서 아인슈페너. 창가 자리는 일찍 가야 한다.', likes: 154, createdAt: '2026-12-04T17:30:00' },
    { id: 'seed-6', img: 'assets/visit-02.jpg', cafe: '시나모롤 스위트카페', region: '서울 마포구 홍대', caption: '들어가자마자 시나모롤 천국. 컵케이크부터 피치소다까지 다 귀여워서 사진만 열 장 찍었다.', likes: 138, createdAt: '2026-12-09T16:40:00' },
    { id: 'seed-7', img: 'assets/visit-04.jpg', cafe: '토끼풀하우스', region: '인천 연수구 송도', caption: '송도 토끼풀하우스. 토끼 케이크에 파스텔 소품, 거울 포토존까지 한 바퀴 돌았다.', likes: 121, createdAt: '2026-12-03T15:10:00' },
    { id: 'seed-8', img: 'assets/visit-06.jpg', cafe: '미뉴브', region: '대전 중구 대흥', caption: '대흥동 미뉴브 두 번째 방문. 계절 메뉴가 바뀌어서 또 갔는데 이번에도 성공.', likes: 87, createdAt: '2026-12-02T13:25:00' },
    { id: 'seed-9', img: 'assets/visit-07.jpg', cafe: '샤르망', region: '대전 중구 은행동', caption: '은행동 샤르망 메론파르페. 과일이 진짜 산처럼 올라가서 어디부터 먹을지 한참 고민했다.', likes: 133, createdAt: '2026-12-01T19:05:00' },
    { id: 'seed-10', img: 'assets/visit-09.jpg', cafe: '카페 데오', region: '대전 서구 도안', caption: '도안동 카페 데오. 자정까지 해서 늦게 들르기 좋고, 딸기 빙수는 여름이 아니어도 맛있다.', likes: 104, createdAt: '2026-11-30T21:15:00' }
  ];

  var FEED_PICKS = [
    'assets/visit-01.jpg', 'assets/visit-02.jpg', 'assets/visit-03.jpg', 'assets/visit-04.jpg', 'assets/visit-05.jpg',
    'assets/visit-06.jpg', 'assets/visit-07.jpg', 'assets/visit-08.jpg', 'assets/visit-09.jpg', 'assets/visit-10.jpg'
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
      .filter(function (f) { return f && f.img; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  // 체험 계정 · 간편로그인 첫 로그인에 예쁜 피드 10장을 채워 둡니다 (회원가입 계정은 빈 상태)
  // 이미 예전에 5장만 채워 둔 브라우저도 빠진 사진만 채워 10장이 되도록 매번 확인합니다
  function seedFeeds(userId) {
    if (store.get('feedseeded-v2:' + userId)) return;
    FEED_SEEDS.forEach(function (seed) {
      if (store.get('feed:' + userId + ':' + seed.id)) return;
      store.set('feed:' + userId + ':' + seed.id, {
        id: seed.id, userId: userId, img: seed.img, cafe: seed.cafe, region: seed.region,
        caption: seed.caption, likes: seed.likes, createdAt: seed.createdAt
      });
    });
    store.set('feedseeded-v2:' + userId, true);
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
      return '<button class="feedcell" type="button" data-feed="' + esc(f.id) + '" aria-label="' + esc(f.cafe || '카페') + ' 피드 보기">' +
        '<img src="' + esc(f.img) + '" alt="' + esc(f.caption || f.cafe || '카페 피드 사진') + '" loading="lazy" decoding="async">' +
        '<span class="feedcell__hover">' +
          '<span class="feedcell__likes">♥ ' + Number(f.likes || 0).toLocaleString('ko-KR') + '</span>' +
          '<span class="feedcell__cafe">' + esc(f.cafe || '') + '</span>' +
        '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  // ---- 피드 공통 (내 피드 + 커뮤니티에 공개되는 피드) ----
  function normalizeFeed(f) {
    return {
      id: f.id,
      userId: f.userId || '',
      nick: f.nick || '카페모아',
      img: f.img,
      cafe: f.cafe || '',
      region: f.region || '',
      caption: f.caption || '',
      likes: Number(f.likes || 0),
      createdAt: f.createdAt || new Date().toISOString(),
      mine: !!(state.session && f.userId && f.userId === state.session.id)
    };
  }

  // 커뮤니티에는 시드 피드 + 내가 올린 피드(전체 공개)가 함께 보입니다
  function allFeeds() {
    var out = SEED_FEEDS.map(normalizeFeed);
    if (state.session) {
      store.keys('feed:' + state.session.id + ':').forEach(function (key) {
        var f = store.get(key);
        if (f && f.img) out.push(normalizeFeed(f));
      });
    }
    return out.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function findFeed(feedId) {
    for (var i = 0; i < SEED_FEEDS.length; i += 1) {
      if (SEED_FEEDS[i].id === feedId) return normalizeFeed(SEED_FEEDS[i]);
    }
    if (!state.session) return null;
    var own = store.get('feed:' + state.session.id + ':' + feedId);
    return own ? normalizeFeed(own) : null;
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
      '<button class="feedpost__photo" type="button" data-feed="' + esc(feed.id) + '" aria-label="' + esc(feed.cafe) + ' 피드 크게 보기">' +
        '<img src="' + esc(feed.img) + '" alt="' + esc(feed.caption || feed.cafe) + '" loading="lazy" decoding="async">' +
      '</button>' +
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

  function feedPreviewHTML() {
    var d = state.feedDraft;
    if (!d.img) return '<span class="feedform__hint">사진을 고르면 여기에 미리 보입니다</span>';
    return '<img src="' + esc(d.img) + '" alt="선택한 사진 미리보기">';
  }

  function renderFeedPreview() {
    var box = $('#feedPreview');
    if (box) box.innerHTML = feedPreviewHTML();
    $$('[data-feedpick]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-feedpick') === state.feedDraft.img);
    });
  }

  function feedComposeHTML() {
    return '<form class="feedform" id="feedForm" novalidate>' +
      '<div class="field">' +
        '<span class="field__label">내 사진 첨부</span>' +
        '<label class="filefield" for="feedFile">' +
          '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="6" width="17" height="13" rx="3"/><circle cx="12" cy="12.5" r="3"/><path d="M16.5 6 15 3.8h-6L7.5 6"/></svg>' +
          '<span class="filefield__text" id="feedFileName">사진 선택 (JPG · PNG)</span>' +
          '<input class="filefield__input" id="feedFile" type="file" accept="image/*">' +
        '</label>' +
        '<p class="field__hint">선택한 사진은 최대 600px·JPEG로 줄여 저장됩니다.</p>' +
      '</div>' +
      '<div class="feedform__preview" id="feedPreview">' + feedPreviewHTML() + '</div>' +
      '<p class="feedform__label">기본 감성 사진에서 빠르게 고르기</p>' +
      '<div class="feedpicks" role="group" aria-label="기본 사진 선택">' +
        FEED_PICKS.map(function (src) {
          return '<button class="feedpick" type="button" data-feedpick="' + esc(src) + '" aria-label="기본 사진 선택">' +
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
    state.feedDraft = { img: '', cafe: '', region: '', caption: '', error: '' };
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

    if (!state.feedDraft.img) { fail('사진을 선택해 주세요.'); return; }
    if (cafe.length < 1) { fail('카페 이름을 입력해 주세요.'); return; }

    var id = uid('fd');
    var saved = store.set('feed:' + state.session.id + ':' + id, {
      id: id, userId: state.session.id, nick: state.session.nick, img: state.feedDraft.img, cafe: cafe, region: region,
      caption: caption, likes: 0, createdAt: new Date().toISOString(), visibility: 'public'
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
      '<div class="feeddetail__media"><img src="' + esc(feed.img) + '" alt="' + esc(feed.caption || feed.cafe) + '"></div>' +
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
    if (ds.price) { toggleInList(state.prices, ds.price); renderFilterChips(); renderGrid(); return; }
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
    if (ds.feedpick) { state.feedDraft.img = ds.feedpick; renderFeedPreview(); return; }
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
    if (el.id === 'communitySort') { state.communitySort = el.value; renderCommunity(); }
    if (el.id === 'feedFile') {
      var file = el.files && el.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) { toast('이미지 파일만 올릴 수 있습니다'); return; }
      resizeImageFile(file, function (dataUrl) {
        if (!dataUrl) { toast('이미지를 읽지 못했습니다'); return; }
        state.feedDraft.img = dataUrl;
        var nameEl = $('#feedFileName');
        if (nameEl) {
          nameEl.textContent = file.name || '선택한 사진';
          var box = nameEl.closest('.filefield');
          if (box) box.classList.add('is-filled');
        }
        renderFeedPreview();
      });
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
      state.prices = [];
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
