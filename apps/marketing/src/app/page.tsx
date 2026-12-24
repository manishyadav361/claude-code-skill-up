import { Calculator } from "../components/Calculator";
import { ChatDemo } from "../components/ChatDemo";
import { Hero } from "../components/Hero";
import { Invest } from "../components/Invest";
import "./home.css";

export default function Home() {
  return (
    <main className="home">
      <Hero />
      <Calculator />
      <Invest />
      <ChatDemo />
    </main>
  );
}
