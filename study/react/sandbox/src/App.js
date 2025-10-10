/* 
Appjs
- 컴포넌트 생성 
export default
- 주요 함수 내부에서 사용할 것
JSX 엘리먼트 
- JavaScript 코드와 HTML 조합으로 표시할 내용을 설명 
- <button/>
style.css
*/

import {useState} from 'react';
import { useQuery } from '@tanstack/react-query';

// 데이터 페칭 함수 
const fetchUser = async() => {
  const response = await fetch('https://jsonplaceholder.typicode.com/users/1');
  if(!response.ok){
    throw new Error('데이터 에러');
  }
  return response.json();
}

function Square({value, onSquareClick}) {
  return (
    <button className="square" onClick={onSquareClick}>
      {value}
    </button>
  );
}

export default function Board() {
  //
  // const { data, error, isLoading } = useQuery(['user'],fetchUser);
  const { data, error, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
  });
  if(isLoading) return <p>loading...</p>
  if(error) return <p> error...</p>

  
  const [xIsNext, setXIsNext] = useState(true);
  const [squares, setSquares] = useState(Array(0).fill(null));
  //
  const winner = calculateWinner(squares);
  let status;
  if (winner) {
    status = "winner: " + winner;
  } else {
    status = "Next Player: " + (xIsNext ? "X": "O");
  }
  
  function handleClick(i){
    if (squares[i] || calculateWinner(squares)) {
      return;
    }
    const nextSquares = squares.slice();
    if(xIsNext){
      nextSquares[i] = "O";
    } else {
      nextSquares[i] = "X";
    }
    setSquares(nextSquares);
    setXIsNext(!xIsNext)


  }
  return(
    <>
      <div className='status'>{status}</div>
      <div className="board-row">
        <Square value={squares[0]} onSquareClick={() => handleClick(0)}/>
        <Square value={squares[1]} onSquareClick={() => handleClick(1)}/>
        <Square value={squares[2]} onSquareClick={() => handleClick(2)}/>
      </div>
      <div className="board-row">
        <Square value={squares[3]} onSquareClick={() => handleClick(3)}/>
        <Square value={squares[4]} onSquareClick={() => handleClick(4)}/>
        <Square value={squares[5]} onSquareClick={() => handleClick(5)}/>
      </div>
      <div className="board-row">
        <Square value={squares[6]} onSquareClick={() => handleClick(6)}/>
        <Square value={squares[7]} onSquareClick={() => handleClick(7)}/>
        <Square value={squares[8]} onSquareClick={() => handleClick(8)}/>
      </div>
      <br/>
      <div>
        <h2>사용자 정보</h2>
        <p>이름: {data.name}</p>
        <p>이메일: {data.email}</p>
      </div>
      
    </>
  );
}

function calculateWinner(squares) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
}