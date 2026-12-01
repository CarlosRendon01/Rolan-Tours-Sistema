import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Save, X, Plus, Trash2 } from 'lucide-react';
import { API_CONFIG } from '../../../../config/api';
import { kommoDateTimeToInputs } from '../../../../utils/kommoFormatting';
import './ModalCrearClienteLead.css';

const supportedTypes = new Set(['text', 'textarea', 'url', 'numeric', 'monetary', 'select', 'multiselect', 'radiobutton', 'date', 'date_time', 'checkbox', 'multitext']);
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, Accept: 'application/json' });

export default function ModalEditarLead({ lead, onClose, onSaved }) {
  const [metadata, setMetadata] = useState(null);
  const [form, setForm] = useState(null);
  const [changes, setChanges] = useState({});
  const [contactChanges, setContactChanges] = useState({});
  const [selected, setSelected] = useState([]);
  const [fieldToAdd, setFieldToAdd] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector('button')?.focus();
    const controller = new AbortController();
    axios.get(`${API_CONFIG.BASE_URL}/leads/${lead.id}/kommo`, { headers: headers(), signal: controller.signal })
      .then(({ data }) => {
        setMetadata(data);
        setForm({ name: data.lead.name, price: data.lead.price ?? 0, pipeline_id: data.lead.pipeline_id, status_id: data.lead.status_id });
        setSelected((data.lead.custom_fields_values || []).map((field) => Number(field.field_id)));
      })
      .catch((cause) => { if (!axios.isCancel(cause)) setError(cause.response?.data?.message || 'No se pudo cargar el lead local.'); });
    return () => { controller.abort(); document.body.style.overflow = overflow; previous?.focus(); };
  }, [lead.id]);

  const definitions = metadata?.fields || [];
  const pipelines = metadata?.pipelines || [];
  const stages = pipelines.find((pipeline) => Number(pipeline.id) === Number(form?.pipeline_id))?._embedded?.statuses || [];
  const editable = (field) => supportedTypes.has(field.type) && !field.is_computed;
  const entries = (id) => Object.hasOwn(changes, id) ? changes[id] || [] : metadata?.lead.custom_fields_values?.find((field) => Number(field.field_id) === Number(id))?.values || [];
  const change = (id, values) => setChanges((current) => ({ ...current, [id]: values }));
  const required = (field) => (field.required_stages || []).some((rule) => Number(rule.pipeline_id) === Number(form?.pipeline_id) && Number(rule.status_id) === Number(form?.status_id));
  const requiredFields = definitions.filter(required);
  const contactFields = (metadata?.contact_fields || []).filter(required);
  const contactEntries = (id) => Object.hasOwn(contactChanges, id) ? contactChanges[id] || [] : metadata?.contact?.custom_fields_values?.find((field) => Number(field.field_id) === Number(id))?.values || [];
  const filled = (values) => values.some((entry) => typeof entry.value === 'boolean' ? entry.value : entry.value != null && String(entry.value).trim() !== '');
  const missing = requiredFields.filter((field) => !filled(entries(field.id)));
  const missingContact = contactFields.filter((field) => !filled(metadata?.contact?.custom_fields_values?.find((item) => Number(item.field_id) === Number(field.id))?.values || []));
  const displayed = [...new Set([...requiredFields.map((field) => Number(field.id)), ...selected])];
  const saveContact = async () => {
    setSaving(true); setError('');
    try {
      const { data } = await axios.patch(`${API_CONFIG.BASE_URL}/leads/${lead.id}/kommo/contact`, {
        local_version: metadata.contact.local_version,
        custom_fields_values: Object.entries(contactChanges).map(([id, values]) => ({ field_id: Number(id), values: values?.length ? values : null })),
      }, { headers: headers() });
      setMetadata((current) => ({ ...current, contact: data.contact })); setContactChanges({});
    } catch (cause) { setError(cause.response?.data?.message || 'No se pudieron guardar los datos del cliente.'); }
    finally { setSaving(false); }
  };
  const close = () => { if (!saving) onClose(); };

  const save = async (event) => {
    event.preventDefault();
    if (missing.length || missingContact.length || Object.keys(contactChanges).length) { setError('Completa los campos obligatorios y guarda los datos del cliente antes de cambiar de etapa.'); return; }
    setSaving(true); setError('');
    try {
      const { data } = await axios.patch(`${API_CONFIG.BASE_URL}/leads/${lead.id}/kommo`, {
        ...form, price: Number(form.price), pipeline_id: Number(form.pipeline_id), status_id: Number(form.status_id),
        local_version: metadata.lead.local_version,
        custom_fields_values: Object.entries(changes).map(([id, values]) => ({ field_id: Number(id), values: values?.length ? values : null })),
      }, { headers: headers() });
      await onSaved(data.lead); onClose();
    } catch (cause) {
      setError(Object.values(cause.response?.data?.errors || {}).flat().join(' ') || cause.response?.data?.message || 'No se pudo guardar el lead. Revisa la conexión y vuelve a intentarlo.');
    } finally { setSaving(false); }
  };

  const fieldInput = (field, contact = false) => {
    const values = contact ? contactEntries(field.id) : entries(field.id);
    const changeValue = contact ? (id, next) => setContactChanges((current) => ({ ...current, [id]: next })) : change;
    const value = values[0]?.value ?? '';
    if (!editable(field)) return <p>{values.map((entry) => String(entry.value)).join(', ') || 'Sin valor'} · Solo lectura</p>;
    if (['select', 'multiselect', 'radiobutton'].includes(field.type)) {
      const multiple = field.type === 'multiselect';
      const ids = values.map((entry) => String(entry.enum_id ?? field.enums?.find((option) => option.value === entry.value)?.id ?? ''));
      return <select multiple={multiple} value={multiple ? ids : ids[0] || ''} onChange={(event) => changeValue(field.id, Array.from(event.target.selectedOptions).filter((option) => option.value).map((option) => ({ enum_id: Number(option.value), value: option.text })))}>
        {!multiple && <option value="">Sin especificar</option>}{(field.enums || []).map((option) => <option key={option.id} value={option.id}>{option.value}</option>)}
      </select>;
    }
    if (field.type === 'checkbox') return <input type="checkbox" checked={Boolean(value)} onChange={(event) => changeValue(field.id, [{ value: event.target.checked }])} />;
    if (field.type === 'multitext') return <input type="tel" value={value} onChange={(event) => changeValue(field.id, event.target.value ? [{ ...values[0], value: event.target.value, enum_id: values[0]?.enum_id || field.enums?.[0]?.id }, ...values.slice(1)] : [])} />;
    if (field.type === 'textarea') return <textarea rows={3} value={value} onChange={(event) => changeValue(field.id, event.target.value === '' ? [] : [{ value: event.target.value }])} />;
    const date = ['date', 'date_time'].includes(field.type);
    const numeric = ['numeric', 'monetary'].includes(field.type);
    let displayValue = value;
    if (date && value !== '') {
      const parts = kommoDateTimeToInputs(value);
      displayValue = field.type === 'date' ? (/^\d{4}-\d{2}-\d{2}/u.test(String(value)) ? String(value).slice(0, 10) : new Date(Number(value) * 1000).toISOString().slice(0, 10)) : `${parts.fecha}T${parts.hora}`;
    }
    return <input type={field.type === 'date_time' ? 'datetime-local' : date ? 'date' : numeric ? 'number' : field.type === 'url' ? 'url' : 'text'} step={numeric ? 'any' : undefined} value={displayValue} onChange={(event) => {
      const raw = event.target.value;
      let next = raw;
      if (date && raw) next = Math.floor(new Date(field.type === 'date' ? `${raw}T00:00:00Z` : `${raw}:00-06:00`).getTime() / 1000);
      if (numeric && raw) next = Number(raw);
      changeValue(field.id, raw === '' ? [] : [{ value: next }]);
    }} />;
  };

  return <div className="nuevo-cliente-overlay" onClick={close} onKeyDown={(event) => {
    if (event.key === 'Escape') close();
    if (event.key === 'Tab') {
      const controls = [...dialog.current.querySelectorAll('button,input,select,textarea')].filter((element) => !element.disabled);
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
      if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
    }
  }}><section ref={dialog} className="nuevo-cliente-modal" role="dialog" aria-modal="true" aria-labelledby="editar-lead-title" onClick={(event) => event.stopPropagation()}>
    <header className="nuevo-cliente-header"><div><h2 id="editar-lead-title">Editar lead</h2><p>{lead.nombre}</p></div><button type="button" className="nuevo-cliente-close" aria-label="Cerrar" onClick={close} disabled={saving}><X size={20}/></button></header>
    <form onSubmit={save}><div className="nuevo-cliente-content">
      {!form ? !error && <p>Cargando datos locales…</p> : <>
        <fieldset disabled={saving}><legend>Datos y etapa</legend><div className="nuevo-cliente-grid">
          <label>Nombre<input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label>
          <label>Precio<input required type="number" min="0" step="any" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })}/></label>
          <label>Embudo<select required value={form.pipeline_id} onChange={(event) => { const pipeline = pipelines.find((item) => Number(item.id) === Number(event.target.value)); setForm({ ...form, pipeline_id: Number(event.target.value), status_id: pipeline?._embedded?.statuses?.[0]?.id || '' }); }}>{pipelines.map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.name}</option>)}</select></label>
          <label>Etapa<select required value={form.status_id} onChange={(event) => setForm({ ...form, status_id: Number(event.target.value) })}>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select></label>
        </div></fieldset>
        <fieldset disabled={saving}><legend>Campos del lead</legend><div className="nuevo-cliente-add-field"><select aria-label="Campo para añadir" value={fieldToAdd} onChange={(event) => setFieldToAdd(event.target.value)}><option value="">Selecciona un campo</option>{definitions.filter((field) => editable(field) && !displayed.includes(Number(field.id))).map((field) => <option key={field.id} value={field.id}>{field.name}</option>)}</select><button type="button" disabled={!fieldToAdd} onClick={() => { setSelected([...selected, Number(fieldToAdd)]); setFieldToAdd(''); }}><Plus size={16}/>Añadir campo</button></div>
          {displayed.map((id) => { const field = definitions.find((item) => Number(item.id) === id); return field && <div className="nuevo-cliente-custom" key={id}><label>{field.name}{required(field) ? ' *' : ''}{fieldInput(field)}</label>{editable(field) && !required(field) && <button type="button" aria-label={`Vaciar ${field.name}`} onClick={() => { change(id, []); setSelected(selected.filter((item) => item !== id)); }}><Trash2 size={16}/></button>}</div>; })}
        </fieldset>
      </>}
      {form && contactFields.length > 0 && <fieldset disabled={saving}><legend>Datos obligatorios del cliente</legend>
        {!metadata.contact ? <p>Espera a que el webhook vincule el contacto de este lead.</p> : <>
          {contactFields.map((field) => <div className="nuevo-cliente-custom" key={field.id}><label>{field.name} *{fieldInput(field, true)}</label></div>)}
          <button type="button" disabled={!Object.keys(contactChanges).length} onClick={saveContact}>Guardar datos del cliente en Kommo</button>
        </>}
      </fieldset>}
      {form && (missing.length > 0 || missingContact.length > 0) && <p role="status" className="nuevo-cliente-error">Para esta etapa faltan: {[...missing.map((field) => field.name), ...missingContact.map((field) => `${field.name} (cliente)`)].join(', ')}.</p>}
      {error && <p role="alert" className="nuevo-cliente-error">{error}</p>}
    </div><footer className="nuevo-cliente-footer"><button type="button" onClick={close} disabled={saving}>Cancelar</button><button disabled={!form || saving || missing.length > 0 || missingContact.length > 0 || Object.keys(contactChanges).length > 0}><Save size={16}/>{saving ? 'Guardando…' : 'Guardar en Kommo'}</button></footer></form>
  </section></div>;
}
