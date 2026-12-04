import { BrowserRouter, Link, Route, Routes } from "react-router";
import Layout from "./components/Layout";
import Inicio from "./pages/Inicio";
import Assunto from "./pages/Assunto";

function NaoEncontrado() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold">Página não encontrada</h1>
      <Link to="/" className="mt-4 inline-block text-tinta-2 underline underline-offset-4 hover:text-tinta">
        Voltar para os assuntos
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/a/:slug/*" element={<Assunto />} />
          <Route path="*" element={<NaoEncontrado />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
