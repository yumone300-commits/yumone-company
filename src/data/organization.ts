import {site} from './site';

// 염원컴퍼니·대표 염혜단의 구조화 데이터(JSON-LD).
// 값의 출처: src/data/site.ts·navigation.ts(회사명·주소·연락처·사업자등록번호),
// 공식 채널(네이버 블로그·인스타그램·유튜브 프차언니), 브런치·링크드인 프로필,
// 학력·저서는 education-academy(염원 SV 아카데미) 소개 원문.
// 확인되지 않은 경력·수치는 추가하지 않습니다.
export const organizationId = site.url + '/#organization';
export const founderId = site.url + '/#founder';

const officialChannels = [
  'https://blog.naver.com/yumone_company', // 염원컴퍼니 공식 블로그
  'https://www.instagram.com/fc_aunni/', // 프차언니 인스타그램
  'https://www.youtube.com/channel/UCtKvK32-z-SQ_giQtD_fX3w', // 프차언니 유튜브
];

// 대표 개인 프로필(회사 채널과 구분해 Person에 연결)
const founderProfiles = [
  'https://brunch.co.kr/@e00d0fdc0c534da',
  'https://www.linkedin.com/in/혜단-염-9ba7a5454/',
];

export const organizationSchema = {
  '@type': 'Organization',
  '@id': organizationId,
  name: '주식회사 염원컴퍼니',
  alternateName: ['Yumone Company', '염원컴퍼니'],
  url: site.url,
  description: site.companyDescription,
  foundingDate: '2022-10-25',
  founder: {'@id': founderId},
  logo: site.url + '/images/yumone-official-logo.png',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '남부순환로 350길 11, 8층',
    addressLocality: '서초구',
    addressRegion: '서울특별시',
    addressCountry: 'KR',
  },
  telephone: '+82-2-6949-6859',
  email: 'yumone300@gmail.com',
  identifier: {'@type': 'PropertyValue', name: '사업자등록번호', value: '147-86-03066'},
  areaServed: {'@type': 'Country', name: '대한민국'},
  sameAs: [...officialChannels, ...founderProfiles],
};

export const founderSchema = {
  '@type': 'Person',
  '@id': founderId,
  name: '염혜단',
  alternateName: 'Hyedan Yeom',
  jobTitle: '대표이사',
  worksFor: {'@id': organizationId},
  url: site.url + '/about/#ceo',
  image: site.url + site.ceoPhoto,
  description:
    '외식 프랜차이즈 본사와 소상공인을 위한 마케팅 컨설팅·교육 전문가입니다. 본사·슈퍼바이저·가맹점주 교육과 AI 검색 마케팅을 다루며, 『장사의 기술』을 썼고 유튜브 채널 〈프차언니〉를 운영합니다.',
  knowsAbout: ['프랜차이즈 마케팅', '가맹사업', '프랜차이즈 본사·가맹점주 교육', 'AI 검색 최적화(SEO·AEO·GEO)'],
  alumniOf: [
    {'@type': 'CollegeOrUniversity', name: '숭실대학교 중소기업대학원'},
    {'@type': 'CollegeOrUniversity', name: '숭실대학교'},
  ],
  hasCredential: [
    {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: '석사',
      name: '경영학 석사(유통 프랜차이즈 전공)',
      recognizedBy: {'@type': 'CollegeOrUniversity', name: '숭실대학교 중소기업대학원'},
    },
    {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: '학사',
      name: '경제학 학사',
      recognizedBy: {'@type': 'CollegeOrUniversity', name: '숭실대학교'},
    },
  ],
  sameAs: [...founderProfiles, officialChannels[2]],
};
