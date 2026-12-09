import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'
import './config/axiosConfig.js';
import App from './App.jsx'
import './index.css'

window.Swal = Swal;

createRoot(document.getElementById('root')).render(
  <App />,
)
