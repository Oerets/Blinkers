# Focus Agent

AI 기반 집중력 보조 에이전트. Cursor API를 사용하여 컴퓨터 사용 패턴을 분석하고 목표에서 벗어나면 알림을 보냅니다.

## 사전 요구 사항

### 1. Node.js 22.13+ 설치 (필수)

`@cursor/sdk`는 Node.js 22.13 이상을 요구합니다.

```bash
# nvm으로 설치 (추천)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
nvm install 22
nvm use 22

# 또는 공식 사이트에서 다운로드
# https://nodejs.org/en/download
```

### 2. macOS 접근성 권한

앱 최초 실행 시 **시스템 환경설정 → 개인 정보 보호 및 보안 → 손쉬운 사용**에서 Focus Agent를 허용해야 합니다. (실행 중인 앱 목록 읽기에 필요)

### 3. Cursor API 키 발급

[cursor.com/dashboard/integrations](https://cursor.com/dashboard/integrations)에서 API 키를 발급받아 앱 설정 탭에 입력합니다.

---

## 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 모드 실행
npm run dev

# 프로덕션 빌드
npm run build
```

---

## 기능

### 1. 자연어 → 캘린더 일정 변환

목표 계획을 자연어로 입력하면 Cursor API가 구조화된 일정으로 변환합니다.

```
예시: "오늘 오전 9~12시 보고서 작성, 오후 2~4시 코딩, 4시부터 자유시간"
```

### 2. 컴퓨터 사용 패턴 모니터링

- 60초마다 실행 중인 앱과 Chrome 활성 탭을 수집 (AppleScript)
- 현재 일정과 비교하여 LLM이 FOCUSED / DISTRACTED 판정 (최소 토큰 사용)

### 3. 집중력 알림 팝업

연속으로 N회 (기본 2회) DISTRACTED 판정 시 팝업 표시:
- **계속 작업하기**: 5분 스누즈
- **오늘은 여기까지**: 1시간 모니터링 중단

### 4. 허용 프로그램/도메인 설정

설정 탭에서 항상 허용할 앱과 도메인을 관리합니다.

---

## 프로젝트 구조

```
src/
├── main/                     # Electron 메인 프로세스
│   ├── index.ts              # 앱 초기화, 팝업 제어, 모니터 루프
│   ├── ipc.ts                # IPC 핸들러 (이벤트 CRUD, 설정)
│   ├── monitor.ts            # AppleScript: 앱/Chrome 탭 수집
│   ├── db/database.ts        # SQLite 데이터베이스
│   └── services/
│       ├── goalParser.ts     # LLM: 자연어 → 일정 JSON
│       └── focusAnalyzer.ts  # LLM: FOCUSED/DISTRACTED 판정
├── preload/index.ts          # IPC 브릿지 (contextBridge)
├── renderer/
│   ├── index.html
│   ├── popup.html
│   └── src/
│       ├── App.tsx           # 메인 앱 (캘린더 탭 + 설정 탭)
│       ├── components/
│       │   ├── GoalInput.tsx     # 자연어 입력창
│       │   ├── CalendarView.tsx  # FullCalendar 주간 뷰
│       │   ├── Settings.tsx      # 설정 UI
│       │   └── FocusPopup.tsx    # 알림 팝업
│       └── styles/globals.css
└── shared/types.ts           # 공유 타입 정의
```

---

## 환경 변수

`.env.example`을 `.env`로 복사하거나 앱 설정 탭에서 직접 API 키를 입력합니다.

```bash
cp .env.example .env
# CURSOR_API_KEY= 값을 채워넣거나 앱 설정에서 입력
```

API 키는 앱 내 설정 탭에서 저장하면 로컬 SQLite에 암호화 없이 저장됩니다. (개인 사용 목적)
