# 단어 암기 서비스

<img src="docs/mainPage.png" width="200">
<img src="docs/wordsPage.png" width="200">
<br>
<br>
<br>

- Next.js, NestJS, MySQL, TypeScript 기반
- turbo 기반 monorepo (서비스 4개, 공통 패키지 2개)
- 일본어, 중국어, 영어, 프랑스어 제공
- 일본어 9221개, 중국어 6312개, 영어 5811개, 프랑스어 250개

## 배포링크

- [일본어](https://japanese-word.magnolia0840.com)
- [중국어](https://chinese-word.magnolia0840.com)
- [영어](https://english-word.magnolia0840.com)
- [프랑스어](https://french-word.magnolia0840.com)

## 구조

화면은 모두 `packages/shared`에 있고, `apps/*`에는 언어마다 다른 설정만 있다.

- `apps/<언어>/src/language.ts`: 제목, 급수, 급수 색, 단어, 음성 언어
- `apps/<언어>/src/app`: 주소와 화면 연결, 글꼴

단어 데이터는 급수마다 나뉘어 있어서, 급수에 들어갈 때 그 급수의 단어만 받는다.
메인 화면에 필요한 전체 개수와 첫 단어는 빌드할 때 뽑아 둔다.

```bash
npm install
npm run dev:japanese
npm test
```

## 회원과 진도 동기화

`apps/api`가 Google 로그인과 기기 간 진도 동기화를 맡는다. 지금은 일본어만 지원한다.

- 화면은 늘 `localStorage`를 읽고 쓰고, 바뀐 단어만 모아 뒤에서 서버로 보낸다. 연결이 끊겨도 계속 외울 수 있다
- 같은 단어를 여러 기기에서 바꾸면 나중에 바꾼 쪽을 따른다
- 단어 번호(`id`)는 바꾸거나 재사용하지 않는다. 새 단어는 맨 뒤에 더한다

`apps/api/.env.example`을 `.env`로 복사해 채운 뒤 실행한다. 웹은 `NEXT_PUBLIC_API_URL`이 있을 때만 로그인을 보여 준다.

```bash
npm run dev -w api
NEXT_PUBLIC_API_URL=http://localhost:4000 npm run dev:japanese
# 이름에 test가 들어간 빈 데이터베이스가 필요하다
TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/word_memory_test npm test -w api
```

## 단어 형태

```json
[
  {
    "koreans": ["…씩", "같은 분량만큼 되풀이함"],
    "hiragana": "-ずつ",
    "kanji": "宛",
    "level": "N1",
    "sentences": [
      {
        "korean": "에너지 자원을 수입에 의존하다",
        "japaneses": "エネルギー<ruby><rb>資源</rb><rt>しげん</rt></ruby>を<ruby><rb>輸入</rb><rt>ゆにゅう</rt></ruby>に<ruby><rb>頼</rb><rt><strong>たよ</strong></rt></ruby><strong>る</strong>"
      },
      {
        "japanese": "<ruby><rb>病気</rb><rt>びょうき</rt></ruby>の<ruby><rb>治癒</rb><rt>ちゆ</rt></ruby>を<ruby><rb>仏力</rb><rt>ぶつりき</rt></ruby>に<ruby><rb>頼</rb><rt><strong>たよ</strong></rt></ruby><strong>る</strong>.",
        "korean": "병의 치유를 불력에 의지하다"
      }
    ]
  }
]
```

## 주요 기능 목록

### 공통

- [x] JLPT 급수별 단어장
- [x] 단어장에는 단어와 예문이 존재
- [x] 암기완료/다시외우기 선택 후 다음 단어로 이동
- [x] 단어장 재접속 시 가장 최근에 보던 단어부터 재시작
- [x] 메인 화면에서 마지막으로 보던 단어부터 이어서 공부
- [x] 카드를 누르면 뒤집혀 발음과 뜻이 나옴
- [x] 좌우 화살표로 이전, 다음 단어로 이동 가능
- [x] 단어 목록에서 고른 단어로 이동 (PC에서는 카드 옆에 항상 표시)
- [x] 설정에서 화면 밝기(시스템, 밝게, 어둡게)를 바꾸고 급수별 진도를 초기화
- [x] PC 단축키: `Space` 뒤집기, `←` `→` 이동, `1` 다시 외우기, `2` 암기 완료
- [x] 예문 클릭 시 원어 음성 나오는 기능
- [x] 각 언어별로 패키지 분리 후 모노레포 적용
- [x] 단어장 별 암기 완료한 단어 갯수 추가
- [x] 단어장의 단어를 다 외운경우 홈으로 돌아가는 Dialog가 나옴

### 일본어

- [ ] 일본어 예문 연습 - 일본어 문장을 보고 해당 문장의 히라가나를 작성

### 중국어

- [x] 중국어 추가

### 영어

- [x] 영어 추가

### 프랑스어

- [x] 프랑스어 추가

### 독일어

- [ ] 독일어 추가 (양질의 독일어 데이터가 없어 보류)

### Bug List

- 같은 key 중복 같은 한자를 가진 단어가 2개 이상 있는 것으로 보임
