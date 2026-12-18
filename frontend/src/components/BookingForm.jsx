import { ArrowLeft, Save } from 'lucide-react';

function BookingForm({
  mode,
  form,
  serviceOptions,
  onChange,
  onServiceChange,
  onSubmit,
  onCancel,
}) {
  const isEditing = mode === 'edit';

  return (
    <>
      <div className="booking-subheading">
        <button type="button" className="booking-back" onClick={onCancel} aria-label="Kembali">
          <ArrowLeft size={21} />
        </button>
        <h2>{isEditing ? 'Edit Daftar Booking' : 'Tambah Booking'}</h2>
      </div>

      <form className="booking-form-shell" onSubmit={onSubmit}>
        <div className="booking-form-panel">
          <h3>{isEditing ? 'Daftar Booking' : 'Tambah booking pelanggan'}</h3>
          <div className="booking-form-grid">
            <div className="booking-form-left">
              <label className="booking-field">
                <span>Nama lengkap</span>
                <input
                  type="text"
                  name="name"
                  placeholder="Isi nama lengkap disini........"
                  value={form.name}
                  onChange={onChange}
                  required
                />
              </label>

              <label className="booking-field">
                <span>Tanggal booking</span>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={onChange}
                  required
                />
              </label>

              <label className="booking-field">
                <span>Jam booking</span>
                <input
                  type="time"
                  name="time"
                  value={form.time}
                  onChange={onChange}
                  required
                />
              </label>

              <label className="booking-field">
                <span>Status booking</span>
                <select name="status" value={form.status} onChange={onChange}>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Dikonfirmasi">Dikonfirmasi</option>
                </select>
              </label>

              <label className="booking-field">
                <span>Keluhan singkat</span>
                <textarea
                  name="complaint"
                  placeholder="Isi keluhan singkat disini........"
                  value={form.complaint}
                  onChange={onChange}
                  rows="2"
                />
              </label>
            </div>

            <div className="booking-form-right">
              <fieldset className="booking-services">
                <legend>Jenis Layanan</legend>
                <div className="booking-service-options">
                  {serviceOptions.map((service) => (
                    <label className="booking-service-option" key={service.name}>
                      <input
                        type="radio"
                        name="service"
                        value={service.name}
                        checked={form.service === service.name}
                        onChange={onServiceChange}
                        required
                      />
                      <span>{service.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="booking-field booking-duration-field">
                <span>Durasi layanan</span>
                <span className="booking-input-suffix">
                  <input
                    type="number"
                    name="duration"
                    min="1"
                    placeholder="Isi durasi layanan......."
                    value={form.duration}
                    onChange={onChange}
                    required
                  />
                  <strong>Menit</strong>
                </span>
              </label>

              <label className="booking-field booking-price-field">
                <span>Harga sesuai katalog</span>
                <input
                  type="text"
                  name="price"
                  placeholder="Harga sesuai dengan katalog"
                  value={form.price}
                  onChange={onChange}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="booking-form-actions">
          <button type="button" className="booking-cancel-button" onClick={onCancel}>
            Batal
          </button>
          <button type="submit" className="booking-save-button">
            {isEditing ? 'Simpan Perubahan' : 'Simpan Booking'}
            <Save size={13} aria-hidden="true" />
          </button>
        </div>
      </form>
    </>
  );
}

export default BookingForm;
