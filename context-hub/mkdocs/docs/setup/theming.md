# 테마 커스터마이징

MkDocs Material 테마의 외관을 커스터마이징하는 방법을 안내합니다.

## 색상 팔레트

### 라이트/다크 모드 토글

```yaml
theme:
  palette:
    - scheme: default
      primary: indigo
      accent: indigo
      toggle:
        icon: material/brightness-7
        name: Switch to dark mode
    - scheme: slate
      primary: indigo
      accent: indigo
      toggle:
        icon: material/brightness-4
        name: Switch to light mode
```

### 사용 가능한 색상

- `red`, `pink`, `purple`, `deep purple`
- `indigo`, `blue`, `light blue`, `cyan`
- `teal`, `green`, `light green`, `lime`
- `yellow`, `amber`, `orange`, `deep orange`
- `brown`, `grey`, `blue grey`

## 폰트 설정

```yaml
theme:
  font:
    text: Roboto
    code: Roboto Mono
```

## 아이콘 커스터마이징

### 기본 아이콘 설정

```yaml
theme:
  icon:
    logo: material/library
    repo: fontawesome/brands/git-alt
```

### 커스텀 아이콘

```yaml
theme:
  icon:
    admonition:
      note: octicons/tag-16
      abstract: octicons/checklist-16
```

## 추가 변수

```yaml
extra:
  social:
    - icon: fontawesome/brands/github
      link: https://github.com/username
    - icon: fontawesome/brands/twitter
      link: https://twitter.com/username
```

!!! example "예제"
위 설정들을 조합하여 나만의 독특한 테마를 만들어보세요!
