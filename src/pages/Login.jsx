import { useState } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { PaginaTemplate } from '../components/templates/PaginaTemplate';
import { Seo } from '../components/atoms/Seo';
import { FormularioLogin } from '../components/organisms/FormularioLogin';
import { FormularioRegistro } from '../components/organisms/FormularioRegistro';
import '../styles/pages/Login.css';

function Login() {
  const [pestana, setPestana] = useState('login');

  return (
    <>
      <Seo titulo="Mi cuenta" descripcion="Inicia sesión o regístrate en Nevula." ruta="/login" noindex />
      <PaginaTemplate
        id="login"
        titulo="Mi cuenta"
        claseSeccion="seccion-acceso"
        claseContenido="acceso-contenido"
        claseTitulo="acceso-titulo"
      >
        <Tabs
          activeKey={pestana}
          onSelect={(clave) => setPestana(clave)}
          variant="pills"
          justify
          className="acceso-tabs"
        >
          <Tab eventKey="login" title="Iniciar sesión">
            <FormularioLogin />
          </Tab>
          <Tab eventKey="registro" title="Registrarse">
            <FormularioRegistro onRegistrado={() => setPestana('login')} />
          </Tab>
        </Tabs>
      </PaginaTemplate>
    </>
  );
}

export default Login;
