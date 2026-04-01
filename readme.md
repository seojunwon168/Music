# 🎵 K-MusicShare (가칭: 우리나라 음악 추천 및 공유 플랫폼)

K-MusicShare는 한국 대중음악(K-Pop), 인디음악, 옛날 가요 등 다양한 우리나라 음악 중 자신의 '인생곡'이나 숨겨진 명곡을 소개하고, 다른 이용자들과 음악 취향을 공유할 수 있는 커뮤니티 플랫폼입니다.

## 📌 주요 기능 (Key Features)

1. **사용자 관리 (User Management)**
   * 회원가입 및 로그인 (이메일 및 카카오/네이버 등 국내 소셜 로그인 지원)
   * 마이페이지 (나의 추천 글, 좋아요 누른 글, 비슷한 취향의 유저 팔로잉 목록)

2. **우리나라 음악 추천 및 공유 (Music Recommendation)**
   * 한국 음악 추천 게시글 작성 (음악 검색 및 첨부, 곡에 얽힌 사연이나 감상평 작성)
   * 앨범 커버 이미지 및 곡 정보 자동 불러오기 (Melon, Bugs, YouTube Music API 등 연동)
   * YouTube 뮤직비디오 또는 오디오 링크 임베드 기능으로 바로 듣기 지원

3. **소셜 및 상호작용 (Social Interaction)**
   * 추천 글에 대한 '좋아요(하트)' 및 '댓글' 달기
   * 취향이 비슷한 유저 팔로우 기능 및 피드 공유
   * 주간/월간 국내 인기 추천 음악 Top 10 차트 및 유저 랭킹 제공

4. **한국 음악 맞춤형 검색 및 태그 (Search & Tags)**
   * 곡명, 아티스트, 장르별 검색 지원 (예: K-Pop, 트로트, 발라드, 힙합, 인디)
   * 기분/상황별 태그 검색 지원 (예: #드라이브, #비오는날, #출근길, #노동요)

## 🛠️ 기술 스택 (Tech Stack)

* **Frontend:** React.js / Next.js, TailwindCSS
* **Backend:** Node.js (Express) 또는 Spring Boot (Java)
* **Database:** SQLite (초기 개발용) / MySQL / PostgreSQL (운영용)
* **API:** YouTube Data API (음악 메타데이터 및 영상 검색용)

## 🚀 작업 방법 및 개발 워크플로우 (Development Workflow)

1. **요구사항 분석 및 기획 (Planning)**
   * 핵심 타겟층 확립 및 한국 음악 특성에 맞는 상세 기능 정의서 작성
   * 화면 설계서(Wireframe) 및 스토리보드 제작 (Figma 등 디자인 툴 활용)

2. **데이터베이스 및 API 설계 (Architecture)**
   * 테이블 설계 및 ERD(Entity Relationship Diagram) 구조화 (`music_share.db` 스키마 참고)
   * 곡 정보, 게시글, 댓글 등 필요한 RESTful API 명세서 작성

3. **기본 환경 세팅 및 백엔드 개발 (Backend Development)**
   * 개발 환경 세팅 (Node.js) 및 SQLite 데이터베이스 연동
   * 회원 인증 및 인가 처리, 관련 보안 적용 (JWT 활용)
   * 주요 기능(게시글 작성, 곡 정보 검색, 추천 등) CRUD API 구현

4. **프론트엔드 개발 (Frontend Development)**
   * 메인 화면, 게시글 작성 화면 등 공통 UI 컴포넌트 마크업
   * 완성된 백엔드 API 연동 및 상태 관리 (Redux, Zustand 등 적용)

5. **테스트 및 배포 (Testing & Deployment)**
   * 모바일 및 PC 브라우저 환경 호환성 체크, 기능 테스트 진단
   * AWS, Vercel, Heroku 등을 활용한 안정적인 웹 서버 배포 및 도메인 설정
