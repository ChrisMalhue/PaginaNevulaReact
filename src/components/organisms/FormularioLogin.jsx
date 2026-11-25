import { useState } from 'react';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import Button from '../atoms/Button';
import { CampoFormulario } from '../molecules/CampoFormulario';
import { loginConApi } from '../../api/auth';
import '../../styles/components/organisms/FormularioAcceso.css';

export function FormularioLogin({ onLoginExitoso }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const recibirDatosLogin = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const datos = new FormData(e.target);
    const correo = String(datos.get('correo') || '').trim();
    const contrasena = String(datos.get('contrasena') || '');

    setEnviando(true);
    setError(null);
    try {
      await loginConApi(correo, contrasena);
      if (onLoginExitoso) {
        onLoginExitoso();
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      setError(err?.message || 'Correo o contraseña incorrectos');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Caluga Component="form" className="formulario-acceso" onSubmit={recibirDatosLogin}>
      <CampoFormulario
        id="login-correo"
        name="correo"
        etiqueta="Correo"
        type="email"
        placeholder="nombre@correo.com"
        autoComplete="email"
        onChange={() => error && setError(null)}
        required
      />
      <CampoFormulario
        id="login-contrasena"
        name="contrasena"
        etiqueta="Contraseña"
        type="password"
        placeholder="Contraseña"
        autoComplete="current-password"
        onChange={() => error && setError(null)}
        required
      />
      {error && (
        <Caluga className="acceso-error" role="alert">
          <Text variant="p">{error}</Text>
        </Caluga>
      )}
      <Button type="submit" className="acceso-boton w-100" disabled={enviando}>
        {enviando ? 'Iniciando sesión…' : 'Iniciar sesión'}
      </Button>
    </Caluga>
  );
}
