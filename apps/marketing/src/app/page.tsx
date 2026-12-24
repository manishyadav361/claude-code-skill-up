import { Calculator } from "../components/Calculator";
import { Hero } from "../components/Hero";
import "./home.css";

export default function Home() {
  return (
    <main className="home">
      <Hero />
      <Calculator />
    </main>
  );
}
