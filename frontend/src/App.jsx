import { useEffect, useState } from "react";

function App() {
  const [data, setData] = useState(null);
  const [text, setText] = useState(""); 
  const [value, setValue]= useState(0)
  useEffect(() => {
    const socket = new WebSocket("ws://127.0.0.1:8000/ws/p1/");

    socket.onmessage = (event) => {
      const received = JSON.parse(event.data);
      setData(received);
      setText(received.message);
      setValue(received.value);
    };

    socket.onopen = () => {
      console.log("WebSocket verbonden");
    };

    socket.onerror = (err) => {
      console.error("WebSocket fout:", err);
    };

    socket.onclose = () => {
      console.log("WebSocket gesloten");
    };

    return () => socket.close();
  }, []);

  return (
    <div>
      <h1>React + Django (WebSocket)</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      <p>{text}</p>
      <p>{value}</p>

    </div>
  );
}

export default App;