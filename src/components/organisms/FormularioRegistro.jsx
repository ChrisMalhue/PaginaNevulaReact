import React, { useState } from 'react';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import Button from '../atoms/Button';
import { CampoFormulario } from '../molecules/CampoFormulario';
import { valoresIniciales, validarRegistro } from '../../logic/validarRegistro';
import { registrarConApi } from '../../api/auth';
import '../../styles/components/organisms/FormularioAcceso.css';

export function FormularioRegistro({ onRegistrado }) {
  const [valores, setValores] = useState(valoresIniciales);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorApi, setErrorApi] = useState(null);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setValores((prev) => ({ ...prev, [name]: value }));
    if (errorApi) setErrorApi(null);
    // al editar la contraseña también se limpia el error de "no coinciden"
    setErrores((prev) => ({
      ...prev,
      [name]: undefined,
      ...(name === 'contrasena' && { repetir: undefined }),
    }));
  };

  const registrar = async (e) => {
    e.preventDefault();
    if (enviando) return;

    const nuevosErrores = validarRegistro(valores);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }

    setEnviando(true);
    setErrorApi(null);
    try {
      await registrarConApi(valores);
      alert('Registrado exitosamente!');
      setValores(valoresIniciales);
      setErrores({});
      if (onRegistrado) onRegistrado();
    } catch (err) {
      const mensaje =
        err?.estado === 409
          ? 'El nombre de usuario o el correo ya están registrados.'
          : err?.message || 'No se pudo completar el registro.';
      setErrorApi(mensaje);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Caluga Component="form" className="formulario-acceso" onSubmit={registrar} noValidate>
      <CampoFormulario
        id="registro-usuario"
        name="usuario"
        etiqueta="Nombre de usuario"
        type="text"
        placeholder="Elige tu nombre de usuario"
        autoComplete="username"
        value={valores.usuario}
        onChange={manejarCambio}
        error={errores.usuario}
      />
      <CampoFormulario
        id="registro-correo"
        name="correo"
        etiqueta="Correo"
        type="email"
        placeholder="nombre@correo.com"
        autoComplete="email"
        value={valores.correo}
        onChange={manejarCambio}
        error={errores.correo}
      />
      <CampoFormulario
        id="registro-contrasena"
        name="contrasena"
        etiqueta="Contraseña"
        type="password"
        placeholder="Mínimo 8 caracteres, con letra y número"
        autoComplete="new-password"
        value={valores.contrasena}
        onChange={manejarCambio}
        error={errores.contrasena}
      />
      <CampoFormulario
        id="registro-repetir"
        name="repetir"
        etiqueta="Repetir contraseña"
        type="password"
        placeholder="Repite tu contraseña"
        autoComplete="new-password"
        value={valores.repetir}
        onChange={manejarCambio}
        error={errores.repetir}
      />
      {errorApi && (
        <Caluga className="acceso-error" role="alert">
          <Text variant="p">{errorApi}</Text>
        </Caluga>
      )}
      <Button type="submit" className="acceso-boton w-100" disabled={enviando}>
        {enviando ? 'Registrando…' : 'Registrarse'}
      </Button>
    </Caluga>
  );
}