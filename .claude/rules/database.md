---
paths:
  - "apps/api/**"
---

# 테이블 컨벤션

테이블을 만들거나 고칠 때 아래 시각 컬럼을 맞춘다. 마이그레이션은 `apps/api/src/database.ts`에 있다.

| 컬럼 | 넣는 테이블 | 값을 넣는 쪽 |
| --- | --- | --- |
| `created_at` | 모든 테이블 (`migrations` 제외) | DB 기본값 |
| `updated_at` | 행을 만든 뒤 고칠 수 있는 테이블 | 처음에는 DB 기본값, 고칠 때는 `UPDATE`하는 코드 |
| `deleted_at` | 지운 행을 되살리거나 기록으로 남겨야 하는 테이블 | 지우는 코드 |

- `created_at`, `updated_at`은 `BIGINT NOT NULL DEFAULT ${NOW}`, `deleted_at`은 `BIGINT NULL`로 만든다.
  모두 밀리초 단위 UTC다
- `BIGINT`는 `ON UPDATE`로 자동으로 바뀌지 않는다. 행을 고치는 쿼리에서 `updated_at`도 함께 바꾼다
- 실제로 바뀐 값이 없으면 `updated_at`도 바꾸지 않는다

## deleted_at

- 개인정보는 `deleted_at`으로 숨기지 않고 행을 지운다. 개인정보 처리방침에 탈퇴하면 바로 지운다고 적혀 있다.
  그래서 `users`, `sessions`, `word_progress`, `level_position`에는 없다
- `deleted_at`이 있는 테이블을 읽을 때는 `deleted_at IS NULL`을 조건에 넣는다
- 유일 키가 있으면, 지운 행이 같은 값을 다시 넣는 것을 막지 않는지 확인한다

## 비슷한 이름

`word_progress`와 `level_position`의 `changed_at`은 `updated_at`과 다르다. 사용자가 기기에서 바꾼 시각이고,
두 기기의 변경이 부딪칠 때 나중 것을 고르는 데 쓴다. `updated_at`은 서버가 행을 고친 시각이다.
