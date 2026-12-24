import { Calculator } from "../components/Calculator";
import { ChatDemo } from "../components/ChatDemo";
import { Closing } from "../components/Closing";
import { Hero } from "../components/Hero";
import { Invest } from "../components/Invest";
import { Questions } from "../components/Questions";
import { Trust } from "../components/Trust";
import "./home.css";

export default function Home() {
  return (
    <main className="home">
      <Hero />
      <Calculator />
      <Invest />
      <ChatDemo />
      <Trust />
      <Closing />
      <Questions />
    </main>
  );
}
