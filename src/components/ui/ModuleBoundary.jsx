import { Component } from 'react';

export default class ModuleBoundary extends Component {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() {
    if (this.state.error) return <div className="ui-module-loading" role="alert"><p>No se pudo abrir esta pantalla. Comprueba la conexión e intenta nuevamente.</p><button className="ui-primary-button" onClick={() => window.location.reload()}>Volver a cargar</button></div>;
    return this.props.children;
  }
}
