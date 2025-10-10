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
