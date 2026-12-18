import { useState } from 'react';
import { Pencil, Save, X } from 'lucide-react';

const formatBookingDate = (date) => {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
};

function BookingDetail({ booking, services, onClose, onSave }) {
  const [draft, setDraft] = useState(() => ({ ...booking }));
  const [isEditing, setIsEditing] = useState(false);

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  const selectService = (event) => {
    const service = services.find((option) => option.name === event.target.value);
    setDraft((current) => ({
      ...current,
      service: event.target.value,
      duration: service?.duration ?? current.duration,
    }));
  };

  const save = (event) => {
    event.preventDefault();
    onSave(draft);
    setIsEditing(false);
  };

  return (
    <>
      <button
        type="button"
        className="booking-detail-backdrop"
        onClick={onClose}
        aria-label="Tutup detail booking"
      />
      <aside className="booking-detail-panel" aria-label={`Detail booking ${booking.name}`}>
        <div className="booking-detail-panel-heading">
          <h2>Daftar Booking</h2>
          <button type="button" onClick={onClose} aria-label="Tutup detail booking">
            <X size={17} />
          </button>
        </div>
        <form className="booking-detail-panel-form" onSubmit={save}>
          <section className="booking-detail-form-panel">
            <div className="booking-detail-form-grid">
              <div className="booking-detail-form-column">
                <label className="booking-field">
                  <span>Nama Lengkap</span>
                  <input
                    name="name"
                    value={draft.name}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label className="booking-field">
                  <span>Tanggal Booking</span>
                  <input
                    name="date"
                    type={isEditing ? 'date' : 'text'}
                    value={isEditing ? draft.date : formatBookingDate(draft.date)}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label className="booking-field">
                  <span>Jam Booking</span>
                  <input
                    name="time"
                    type={isEditing ? 'time' : 'text'}
                    value={isEditing ? draft.time : draft.time.replace(':', '.')}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
                <label className="booking-field">
                  <span>Keluhan Singkat</span>
                  <textarea
                    name="complaint"
                    value={draft.complaint}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                  />
                </label>
              </div>
              <div className="booking-detail-form-column">
                <fieldset className="booking-services">
                  <legend>Jenis Layanan</legend>
                  <div className="booking-service-options">
                    {services.map((service) => (
                      <label className="booking-service-option" key={service.name}>
                        <input
                          type="radio"
                          name="service"
                          value={service.name}
                          checked={draft.service === service.name}
                          onChange={selectService}
                          disabled={!isEditing}
                        />
                        <span>{service.name}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="booking-field">
                  <span>Durasi Layanan</span>
                  <span className="booking-input-suffix">
                    <input
                      type="number"
                      name="duration"
                      min="1"
                      value={draft.duration}
                      onChange={updateDraft}
                      readOnly={!isEditing}
                    />
                    <strong>Menit</strong>
                  </span>
                </label>
                <label className="booking-field">
                  <span>Harga sesuai katalog</span>
                  <input
                    name="price"
                    value={draft.price}
                    onChange={updateDraft}
                    readOnly={!isEditing}
                    placeholder="harga sesuai katalog"
                  />
                </label>
              </div>
            </div>
          </section>
          <div className="booking-detail-panel-actions">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              aria-pressed={isEditing}
            >
              <Pencil size={13} aria-hidden="true" />
              Edit
            </button>
            <button type="submit">
              <Save size={13} aria-hidden="true" />
              Simpan
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}

export default BookingDetail;
