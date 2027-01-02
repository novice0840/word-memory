---
paths:
  - "apps/api/**"
---

# 테이블 컨벤션

테이블은 `apps/api/src/schema.ts`에 Drizzle 스키마로 정의한다.

## 테이블을 바꿀 때

1. `schema.ts`를 고치고 `apps/api`에서 `npm run db:generate -- --name=<바꾼 내용>`을 실행한다
2. `drizzle/`에 생긴 SQL을 읽어 본다. 행이 있는 DB에서도 실행되는지, 지우면 안 되는 컬럼을 지우지 않는지 확인한다
3. `drizzle/`에 생긴 파일을 모두 커밋한다. 배포하면 서버가 시작할 때 실행한다

- 이미 배포한 SQL은 고치지 않고 새로 만든다
- `drizzle-kit push`는 쓰지 않는다. 실행한 기록이 남지 않는다
- 배포 중에는 옛 서버가 몇 초 동안 함께 떠 있다. 옛 서버가 쓰는 컬럼은 다음 배포에서 지운다

## 시각 컬럼

| 컬럼 | 넣는 테이블 | 정의 |
| --- | --- | --- |
| `created_at` | 모든 테이블 | `createdAt()` |
| `updated_at` | 행을 만든 뒤 고칠 수 있는 테이블 | `updatedAt()` |
| `deleted_at` | 지운 행을 되살리거나 기록으로 남겨야 하는 테이블 | `datetime("deleted_at", { mode: "string", fsp: 3 })` |

- 시각은 모두 한국 시간(KST) `DATETIME(3)`으로 저장한다. DB를 직접 열어 봐도 알아볼 수 있게 하기 위해서다.
  숫자나 UTC로 저장하지 않는다
- Drizzle의 `mode: "date"`는 쓰지 않는다. 값을 UTC로 바꿔 저장한다
- 코드에서 시각을 넘길 때는 `toKst()`를, SQL에서 지금 시각이 필요하면 `NOW(3)`을 쓴다
- `created_at`과 `updated_at`은 DB가 채운다. 쿼리에서 직접 넣지 않는다.
  `updated_at`은 값이 실제로 바뀐 행에서만 바뀐다
- 다른 도구로 접속하면 `NOW()`가 UTC일 수 있다. 직접 고치기 전에 `SET time_zone = '+09:00'`을 실행한다

## deleted_at

- 개인정보는 `deleted_at`으로 숨기지 않고 행을 지운다. 개인정보 처리방침에 탈퇴하면 바로 지운다고 적혀 있다.
  그래서 `users`, `sessions`, `word_progress`, `level_position`에는 없다
- `deleted_at`이 있는 테이블을 읽을 때는 `deleted_at IS NULL`을 조건에 넣는다
- 유일 키가 있으면, 지운 행이 같은 값을 다시 넣는 것을 막지 않는지 확인한다

## 단어

- `words`의 `id`는 급수마다 1부터 빈틈없이 이어져야 한다. 진도가 번호로 저장되고, 앱이 n번째 단어를 n번으로 본다.
  번호를 바꾸거나 단어를 지우지 않고 맨 뒤에 더한다
- `sentences`의 `original`로 음성 파일 이름을 만든다. 예문을 더하거나 고치면 그 예문의 음성도 만들어야 한다
