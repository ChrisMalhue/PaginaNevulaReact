import { Routes, Route } from 'react-router-dom';
import { FaHouse, FaPhone, FaEnvelope } from 'react-icons/fa6';
import NavBar from './components/organisms/Navbar';
import { Footer } from './components/organisms/Footer';
import Home from './pages/Home';
import Eventos from './pages/Eventos';
import EventoDetalle from './pages/EventoDetalle';
import FaqCotizacion from './pages/FaqCotizacion';
import Login from './pages/Login';
import { EventosProvider } from './context/EventosProvider';
import logo from './assets/images/logo.webp';
import { REDES } from './config/seo';
import instagram from './assets/images/instagram.webp';
import youtube from './assets/images/youtube.webp';

function App() {
  return (
    <>
      <NavBar />
      <EventosProvider cargarDesdeApi>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/eventos" element={<Eventos />} />
          <Route path="/eventos/:id" element={<EventoDetalle />} />
          <Route path="/faqcotiza" element={<FaqCotizacion />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </EventosProvider>
      <Footer
        logo={logo}
        enlaces={[
          { label: 'Como trabajamos', href: '/eventos#trabajamos' },
          { label: 'Preguntas Frecuentes', href: '/faqcotiza#faq' },
        ]}
        contactos={[
          { icono: <FaHouse />, texto: 'Av. Alguna Parte' },
          { icono: <FaPhone />, texto: '+56911111111' },
          { icono: <FaEnvelope />, texto: 'correo@gmail.com' },
        ]}
        redes={[
          { nombre: 'Instagram', icono: instagram, href: REDES.instagram },
          { nombre: 'YouTube', icono: youtube, href: REDES.youtube },
        ]}
      />
    </>
  );
}

export default App;
