## Info

### 참고문서

[react learn](https://ko.react.dev/learn)
[useState](https://ko.react.dev/reference/react/useState)

### TODO

비 구조화 할당

## 개요

jsx

- HTML 보다 엄격
- <br /> 같이 태그를 닫아야 함

useState

- useState는 컴포넌트에 state 변수를 추가할 수 있는 React Hook

```jsx
import { useState } from "react";

export default function MyApp() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
  }

  return (
    <div>
      <h1>Counters that update together</h1>
      <p>{count}</p>
      <MyButton count={count} onClick={handleClick} />
      <MyButton count={count} onClick={handleClick} />
    </div>
  );
}

function MyButton({ count, onClick }) {
  return <button onClick={onClick}>Clicked {count} times</button>;
}
```

# --- 2024.11.09(토) ---

Props

- 상위 컴포넌트에게 값을 넘겨주는 방식
- function({values}) -> <div value=""/>

useState

```jsx
import useState from 'react';
function() {
  const [value,setValue] = useState(null);

  function handleClick(){
    setValue('X');
  }
}
```

# React lecture

### 워크스페이스

도구

- ~/workspace/react/lecture
- inflearn
- GPT -> React 대화창

참고자료

- [예시 코드](https://winterlood.notion.site/a873435b477f433ea04a359f89380cc5?v=1bfd06a98a594ce6a4c158f4aafbe0b2)
- [기존 업데이트 내역](https://winterlood.notion.site/6cc37f0d21fe43058419f80146c9e37a)

개요

- React.js는 Node.js 기반의 JavaScript 라이브러리

자바스크립트

- Javascript Engine에 의해 실행
- 엔진은 Chrome과 같은 웹 브라우저에 기본 탑재.

plugin

- meterial design
- prettier
- error lens

## # Node.js

### 개요

- javascript 실행환경 = 구동기
- 웹 브라우저 외에서도 동작할 수 있도록 해줌
  ![alt text](image.png)

실행
터미널에서 node 명령어로 실행

```bash
#
npm init
cat package.json

#
cat << EOF > index.js
node init
EOF
#
node index.js
node init
#
npm run start
```

### 모듈 시스템

내장 모듈 사용

```js
# index.js
const {add} = require("./math");
console.log(add(1, 2));

# math.js
function add(a, b) {
  return a + b;
}

module.exports = {
  add,
};
```

ES 모듈 사용
ES 모듈 사용 시, require의 모듈 시스템(CommonJS)을 사용할 수 없음.

```bash
# 추가
package.json
{
  ...
  "type": "module"
}

# index.js
import { add } from "./math.js"; # 확장자 주의!
console.log(add(1, 2));

# math.js
function add(a, b) {
  return a + b;
}
export { add };
```

exfault default 사용

- 기본 모듈의 함수를 정의
- 이름을 변경하여 사용ᄀ가능

```bash
# index.js
import mul, { add } from "./math.js";
console.log(add(1, 2));
console.log(mul(1, 2));

# math.js
export function add(a, b) {
  return a + b;
}

export default function multiply(a, b) {
  return a * b;
}

```

### Node.js 라이브러리 사용

npm

```bash
# 설치
npm i randomcolor
# package.json 확인
  "dependencies": {
    "randomcolor": "^0.6.2"
  }
# node_modules 확인
```

package.json.lock

- package.json.lock은 실제 설치된 버전
- package.json 파일은 대략적인 버전(^와같은)

## React

### 소개

- Meta에서 개발한 라이브러리
- 기술적인 특징
  - 컴포넌트 기반으로 UI를 표현 -> JS 파일로 컴포넌트를 모듈화
  - 화면 업데이트 구현이 쉽다 -> 선언형 프로그래밍
  - 화면 업데이트가 빠르게 처리된다 -> `Critical Rendering Path` -> Virtual DOM을 이용하여 한번만 DOM을 수정

### Create First React App

Vite(빗)

- React에서 권장하는 Application 생성 도구

```bash
npm create vite@latest
Need to install the following packages:
create-vite@5.5.5
Ok to proceed? (y) y
```

### React 구동원리

실습환경 구성

```
# eslint.cjs 설정
  rules {
  ...
      "no-unused-vars": "off",
      "react/prop-types": "off",
    }
```

### React 컴포넌트

- html을 반환하는 함수
- 첫글자는 대문자로 작성
- App 컴포넌트 = Root 컴포넌트

```js
function App() { # 부모 컴포넌트
  return (
    <>
      <Header /> # 자식 컴포넌트
      <h1>hi react</h1>
    </>
  );
}
```

### JSX

주의 사항

- 중괄호 내부에는 JS 표현식만 넣을 수 있음
- 숫자, 문자열, 배열 값만 렌더링 됨
- 모든 태그는 닫혀있어야 함
- 최상위 태그는 하나여야 함

### Props

- 상위 컴포넌트가 하위 컴포넌트 호출 시, 값을 전달할 수 있음.
- react에서는 자식 컴포넌트에서 부모 컴포넌트로 값을 전달하는 것은 불가능

예시 코드

- `children` 변수로 props 컴포넌트의 하위 컴포넌트를 사용할 수 있음
- ... 스프레드 연산자로 모든 객체를 Props로 넘길 수 있음

```js
# app.js
import "./App.css";
import Header from "./components/Haeder";
import Main from "./components/Main";
import Footer from "./components/Footer";
import Button from "./components/Button";

function App()
  const buttonProps = {
    color: "red",
    text: "cafe",
    a: 1,
    b: 2,
  };

  return (
    <>
      <Button {...buttonProps} />
      <Button text={"카페"} />
      <Button text={"블로그"}>
        <div>자식요소</div>
      </Button>
    </>
  );
}

export default App;

# button.js
const Button = ({ text, color, children }) => {
  return (
    <button style={{ color: color }}>
      {text} - {color}
      {children}
    </button>
  );
};

export default Button;

```

### 이벤트 핸들링

웹 내부에서 발생하는 사용자의 행동(버튼 클릭, 메시지 입력, 스크롤 등)
이벤트 핸들링 -> 이벤트 발생했을 때 그것을 처리하는 것(버튼 클릭 시 경고창 노출)

```js
const Button = ({ text, color, children }) => {
  const onClickButton = (e) => {
    console.log(e);
    console.log(text);
  };
  return (
    <button onClick={onClickButton} style={{ color: color }}>
      {text} - {color}
      {children}
    </button>
  );
};

export default Button;
```

이벤트 핸들러

- 함수의 이름만 전달하도록 주의

이벤트 객체

- 이벤트 객체 -> `SyntheticBaseEvent = 합성 이벤트 `
- 합성이벤트는 브라우저마다 Event 객체가 서로 다른 문제를 해결(크로스 브라우징 이슈)
  ![alt text](image-1.png)

### State - 상태 관리하기

State란?
현재 가지고 있는 형태나 모양을 정의, 변경될 수 있는 값

State 객체
반환 값 확인 시, State 변수와 State 변수의 값을 변경하는 함수
일반적인 변수(let)과는 다르게 State 변수는 화면에서 리렌더링이 됨.
![alt text](image-2.png)

```js
import "./App.css";
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);
  const [light, setLight] = useState("OFF");

  return (
    <>
      <div>
        <h1>{light}</h1>
        <button
          onClick={() => {
            setLight(light === "ON" ? "OFF" : "ON");
          }}
        >
          전구 끄기/켜기
        </button>
      </div>
      <div>
        <h1>{count}</h1>
        <button
          onClick={() => {
            setCount(count + 1);
          }}
        >
          +
        </button>
      </div>
    </>
  );
}

export default App;
```

### State를 Props로 전달하기

리렌더링되는 3가지 상황

- State 값이 변경 될 때
- 자신의 제공받는 Props가 변경될 떄,
- 부모 컴포넌트가 리렌더링 될 때,

예시 코드

- 컴포넌트별로 State를 분리하여 중복되는 리렌더링을 방지(Bulb/Coutner)
- 모듈화를 통해 코드 분리

```js
# App.jsx
import "./App.css";
import { useState } from "react";
import Bulb from "./components/Bulb";
import Counter from "./components/Counter";

function App() {
  const [light, setLight] = useState("OFF");

  return (
    <>
      <Bulb />
      <Counter />
    </>
  );
}

export default App;

# Bulb.jsx
import { useState } from "react";
const Bulb = () => {
  const [light, setLight] = useState("OFF");
  console.log(light);

  return (
    <>
      <div>
        {light === "ON" ? (
          <h1 style={{ backgroundColor: "orange" }}>ON</h1>
        ) : (
          <h1 style={{ backgroundColor: "gray" }}> OFF</h1>
        )}
      </div>
      <div>
        <button
          onClick={() => {
            setLight(light === "ON" ? "OFF" : "ON");
          }}
        >
          전구 끄기/켜기
        </button>
      </div>
    </>
  );
};

export default Bulb;



# Counter.jsx
import { useState } from "react";
const Counter = () => {
  const [count, setCount] = useState(0);

  return (
    <div>
      <h1>{count}</h1>
      <button
        onClick={() => {
          setCount(count + 1);
        }}
      >
        +
      </button>메
    </div>
  );
};

export default Counter;

```

### State로 입력관리 하기

기본 예시

- onChange 함수로 변화 감지 시, 이벤트 핸들러 동작

```js
import { useState } from "react";
const Register = () => {
  const [name, setName] = useState("이름");
  const [birth, setBirth] = useState("");
  const [country, setCountry] = useState("");
  const [bio, setBio] = useState("");

  const onChangeName = (e) => {
    setName(e.target.value);
  };

  const onChnageBirth = (e) => {
    setBirth(e.target.value);
  };

  const onChnageCountry = (e) => {
    setCountry(e.target.value);
  };

  const onChnageBio = (e) => {
    setBio(e.target.value);
  };

  return (
    <div>
      <div>
        <input onChange={onChangeName} placeholder="text" value={name} />
      </div>
      <div>
        <input type="date" onChange={onChnageBirth} />
        {birth}
      </div>
      <div>
        <select value={country} onChange={onChnageCountry}>
          <option></option>
          <option value="kr">kor</option>
          <option value="en">eng</option>
          <option value="jp">jap</option>
        </select>
        {country}
      </div>
      <div>
        <textarea value={bio} onChange={onChnageBio}></textarea>
        {bio}
      </div>
    </div>
  );
};
export default Register;
```

리펙토링 코드

- useState 변수 통합
- `onChange`통합 이벤트 핸들러 구현 =
- [e.target.name]는 **계산된 속성명(computed property name)**문법을 사용하여 객체의 속성 이름을 동적으로 설정

```jsx
import { useState } from "react";
const Register = () => {
  /*
  const [name, setName] = useState("이름");
  const [birth, setBirth] = useState("");
  const [country, setCountry] = useState("");
  const [bio, setBio] = useState("");
  */

  const [input, setInput] = useState({
    name: "",
    birth: "",
    country: "",
    bio: "",
  });

  /*
  const onChangeName = (e) => {
    setInput({
      ...input,
      name: e.target.value,
    });
  };

  const onChnageBirth = (e) => {
    setInput({
      ...input,
      birth: e.target.value,
    });
  };

  const onChnageCountry = (e) => {
    setInput({
      ...input,
      country: e.target.value,
    });
  };

  const onChnageBio = (e) => {
    setInput({
      ...input,
      bio: e.target.value,
    });
  };
  */
  const onChnage = (e) => {
    console.log(e.target.name, e.target.vaule);

    setInput({
      ...input,
      [e.target.name]: e.target.value,
    });
  };
  console.log(input);

  return (
    <div>
      <div>
        <input
          name="name"
          onChange={onChnage}
          placeholder="text"
          value={input.name}
        />
      </div>
      <div>
        <input name="birth" type="date" onChange={onChnage} />
        {input.birth}
      </div>
      <div>
        <select name="country" value={input.country} onChange={onChnage}>
          <option></option>
          <option value="kr">kor</option>
          <option value="en">eng</option>
          <option value="jp">jap</option>
        </select>
        {input.country}
      </div>
      <div>
        <textarea name="bio" value={input.bio} onChange={onChnage}></textarea>
        {input.bio}
      </div>
    </div>
  );
};

export default Register;
```

### useRef로 컴포넌트의 변수 생성하기

예시코드

- 리렌더링을 유발하지 않고 변수를 사용할때
- 일반 변수와의 차이? 두 개의 함수를 같은 변수로 공유하여 사용

```js
import { useState, useRef } from "react";
const Register = () => {
  const [input, setInput] = useState({
    name: "",
    birth: "",
    country: "",
    bio: "",
  });

  const countRef = useRef(0);
  const inputRef = useRef();
  console.log("레지스터 렌더링 ");

  const onChnage = (e) => {
    countRef.current++;
    console.log(countRef.current);

    setInput({
      ...input,
      [e.target.name]: e.target.value,
    });
  };
  console.log(input);

  const onSubmit = () => {
    if (input.name === "") {
      console.log(inputRef.current.focus());
    }
  };
  return (
    <div>
      <div>
        <input
          ref={inputRef}
          name="name"
          onChange={onChnage}
          placeholder="text"
          value={input.name}
        />
      </div>
      <div>
        <input name="birth" type="date" onChange={onChnage} />
        {input.birth}
      </div>
      <div>
        <select name="country" value={input.country} onChange={onChnage}>
          <option></option>
          <option value="kr">kor</option>
          <option value="en">eng</option>
          <option value="jp">jap</option>
        </select>
        {input.country}
      </div>
      <div>
        <textarea name="bio" value={input.bio} onChange={onChnage}></textarea>
        {input.bio}
      </div>
      <button onClick={onSubmit}>제출</button>
    </div>
  );
};

export default Register;
```

### React Hooks

- useState, useRef는 ReactHooks
- 함수 컴포넌트, 커스텀 훅 내부에서만 호출 가능
- 조건부(if,for)로 호출될 수는 없다.
- Custom Hook을 직접 만들 수 있다.

코드 예제
-$use메소드명으로 CustomHook 파일 등록

```js
# app.jsx
import useInput from "../hooks/useInput";

const HookExam = () => {
  const [input, onChange] = useInput();
  return (
    <div>
      <input value={input} onChange={onChange} />
      {input}
    </div>
  );
};
export default HookExam;

# hook/useInput.jsx
import { useState } from "react";
function useInput() {
  const [input, setInput] = useState("");

  const onChnage = (e) => {
    setInput(e.target.value);
  };
  return [input, onChnage];
}
export default useInput;

```

## 카운터 프로젝트 준비

react.js에는 단향향 데이터 흐름만 지원.

State Lifting
![alt text](image-3.png)

## 라이프 사이클

### 라이프 사이클 이란?

1.Mount
컴포넌트가 첫 렌더링

2.Update
컴포넌트 리렌더링

3.UnMount
컴포넌트 화면 제거

### useEffect

- 컴포넌트의 사이드 이펙트를 제어하는 ReactHook
- 원하는 값이 변경되었을 때, 특정 동작을 수행.

기본 사용 코드

```js
import "./App.css";
import Viewer from "./components/Viewer";
import Controller from "./components/Controller";
import { useState, useEffect } from "react";
function App() {
  const [count, setCount] = useState(0);
  const [input, setInput] = useState("");

  useEffect(() => {
    console.log(`count: ${count} / input: ${input}`);
  }, [count, input]);
  // 의존성 배열
  // dependancy array
  // deps

  const onClickButton = (value) => {
    setCount(count + value);
    console.log({ count });
  };
  return (
    <>
      <div className="App">
        <h1>Simple Counter</h1>
        <section>
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
            }}
          />
        </section>
        <section>
          <Viewer count={count} />
        </section>
        <section>
          <Controller onClickButton={onClickButton} />
        </section>
      </div>
    </>
  );
}

export default App;
```

### useEffect로 라이프사이클 제어하기

```js
# 1.mount
useEffect(()=> {
  console.log("mount")
},[]);

# 2.update
useEffect(()=> {
  console.log("mount")
};

3.unmount
useEffect(() => {
  // 클린업, 정리함수
  return () => {
    console.log("unmount");
  };
}, []);
```

### react 개발자 도구

[React 개발자 도구 다운로드 링크](https://chrome.google.com/webstore/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi?hl=ko)

리렌더링 하이라이트
![alt text](image-4.png)

## todolist 프로젝트

### UI 구현

todolist_css_proto 참고.

### 기능 구현

### Read - 투두리스트 렌더링하기


http://localhost:8082/common/api/monitoring/v1/receive/agent?serverInfo.protocol=http&serverInfo.address=172.10.60.87&serverInfo.port=30680&serverId=-1082951330



