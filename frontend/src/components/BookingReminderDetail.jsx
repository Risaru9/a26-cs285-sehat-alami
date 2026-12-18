import { useState } from 'react';
import { ArrowLeft, Pencil, Save } from 'lucide-react';

const services = [
  { name: 'Akupuntur Wajah', duration: '60' },
  { name: 'Akupuntur Slimming', duration: '60' },
  { name: 'Akupuntur Tubuh', duration: '60' },
  { name: 'Bekam', duration: '60' },
  { name: 'Massage Full Body + Totok Wajah', duration: '90' },
  { name: 'Totok Wajah', duration: '30' },
  { name: 'Massage Full Body', duration: '60' },
  { name: 'Akupuntur Kecantikan', duration: '30' },
];

function BookingReminderDetail({ booking, onBack, onSave }) {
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
      serviceLabel: event.target.value === 'Akupuntur Wajah'
        ? 'Akupuntur'
        : event.target.value,
      duration: service?.duration ?? current.duration,
    }));
  };

  const save = (event) => {
    event.preventDefault();
    onSave(draft);
    setIsEditing(false);
  };

  return (
    <section className="booking-reminder-detail-view" aria-label="Detail pengingat booking">
      <div className="booking-reminder-detail-heading">
        <button type="button" onClick={onBack} aria-label="Kembali ke pengingat booking">
          <ArrowLeft size={20} />
        </button>
        <h2>Detail Pengingat Booking</h2>
      </div>

      <form className="booking-reminder-detail-form" onSubmit={save}>
        <div className="booking-reminder-detail-grid">
          <div className="booking-reminder-detail-column">
            <label className="booking-reminder-detail-field">
              <span>Nama lengkap</span>
              <input
                name="name"
                value={draft.name}
                onChange={updateDraft}
                readOnly={!isEditing}
                required
              />
            </label>
            <label className="booking-reminder-detail-field">
              <span>Tanggal booking</span>
              <input
                type="date"
                name="date"
                value={draft.date}
                onChange={updateDraft}
                disabled={!isEditing}
                required
              />
            </label>
            <label className="booking-reminder-detail-field">
              <span>Jam booking</span>
              <input
                type="time"
                name="time"
                value={draft.time}
                onChange={updateDraft}
                disabled={!isEditing}
                required
              />
            </label>
            <label className="booking-reminder-detail-field">
              <span>Status booking</span>
              <select
                name="bookingStatus"
                value={draft.bookingStatus}
                onChange={updateDraft}
                disabled={!isEditing}
              >
                <option value="Menunggu">Menunggu</option>
                <option value="Dikonfirmasi">Dikonfirmasi</option>
                <option value="Selesai">Selesai</option>
              </select>
            </label>
            <label className="booking-reminder-detail-field">
              <span>Keluhan singkat</span>
              <textarea
                name="complaint"
                value={draft.complaint}
                onChange={updateDraft}
                readOnly={!isEditing}
                rows="3"
              />
            </label>
          </div>

          <div className="booking-reminder-detail-column">
            <fieldset className="booking-reminder-detail-services">
              <legend>Jenis Layanan</legend>
              <div>
                {services.map((service) => (
                  <label key={service.name}>
                    <input
                      type="radio"
                      name="service"
                      value={service.name}
                      checked={draft.service === service.name}
                      onChange={selectService}
                      disabled={!isEditing}
                      required
                    />
                    <span>{service.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="booking-reminder-detail-field">
              <span>Durasi layanan</span>
              <span className="booking-reminder-detail-duration">
                <input
                  type="number"
                  name="duration"
                  min="1"
                  value={draft.duration}
                  onChange={updateDraft}
                  readOnly={!isEditing}
                  required
                />
                <strong>Menit</strong>
              </span>
            </label>
            <label className="booking-reminder-detail-field">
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

        <div className="booking-reminder-detail-actions">
          <button
            type="button"
            className="booking-reminder-edit-button"
            onClick={() => setIsEditing(true)}
            disabled={isEditing}
          >
            <Pencil size={13} aria-hidden="true" />
            Edit
          </button>
          <button type="submit" className="booking-reminder-save-button">
            <Save size={13} aria-hidden="true" />
            Simpan Perubahan
          </button>
        </div>
      </form>
    </section>
  );
}

export default BookingReminderDetail;
