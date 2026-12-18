import { useState } from 'react';
import { ArrowLeft, ArrowRight, MoreVertical, Search } from 'lucide-react';
import BookingDetail from './BookingDetail';

const formatLongBookingDate = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

function BookingListPage({
  bookings,
  serviceOptions,
  selectedBooking,
  onBack,
  onEdit,
  onOpenDetail,
  onDeleteRequest,
  onCloseDetail,
  onSaveDetail,
}) {
  const [bookingSearch, setBookingSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [activeMenuId, setActiveMenuId] = useState(null);

  const filteredBookingRows = [...bookings]
    .filter((booking) => (
      booking.name.toLowerCase().includes(bookingSearch.trim().toLowerCase())
      && (!serviceFilter || booking.service === serviceFilter)
      && (!dateFilter || booking.date === dateFilter)
    ))
    .sort((first, second) => (
      second.date.localeCompare(first.date) || second.time.localeCompare(first.time)
    ));
  const pageSize = 5;
  const pageCount = Math.max(1, Math.ceil(filteredBookingRows.length / pageSize));
  const currentPageRows = filteredBookingRows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const firstVisibleRow = filteredBookingRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastVisibleRow = Math.min(currentPage * pageSize, filteredBookingRows.length);
  const dateFilterOptions = [...new Set(bookings.map((booking) => booking.date))].sort().reverse();

  const resetPage = (updateFilter) => (event) => {
    updateFilter(event.target.value);
    setCurrentPage(1);
  };

  return (
    <section className={`booking-workspace booking-all-workspace${selectedBooking ? ' with-detail' : ''}`}>
      <div className="booking-subheading booking-all-heading">
        <button type="button" className="booking-back" onClick={onBack} aria-label="Kembali">
          <ArrowLeft size={21} />
        </button>
        <h2>Daftar Booking</h2>
      </div>
      <div className={`booking-all-content-grid${selectedBooking ? ' with-detail' : ''}`}>
        <div className={`booking-all-panel${selectedBooking ? ' with-detail' : ''}`}>
          <div className="booking-filter-bar">
            <label className="booking-search">
              <Search size={15} aria-hidden="true" />
              <span className="sr-only">Cari nama pelanggan</span>
              <input
                type="search"
                placeholder="Cari Nama Pelanggan disini...."
                value={bookingSearch}
                onChange={resetPage(setBookingSearch)}
              />
            </label>
            <label className="booking-filter-select">
              <span className="sr-only">Filter jenis layanan</span>
              <select value={serviceFilter} onChange={resetPage(setServiceFilter)}>
                <option value="">Jenis Layanan</option>
                {serviceOptions.map((service) => (
                  <option value={service.name} key={service.name}>{service.name}</option>
                ))}
              </select>
            </label>
            <label className="booking-filter-select">
              <span className="sr-only">Filter tanggal booking</span>
              <select value={dateFilter} onChange={resetPage(setDateFilter)}>
                <option value="">Tanggal Booking</option>
                {dateFilterOptions.map((date) => (
                  <option value={date} key={date}>{formatLongBookingDate(date)}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="booking-table-wrap">
            <table className={`booking-table${selectedBooking ? ' compact' : ''}`}>
              <thead>
                <tr>
                  <th scope="col">Nama</th>
                  <th scope="col">Jenis Layanan</th>
                  <th scope="col">Keluhan Singkat</th>
                  <th scope="col">Status</th>
                  <th scope="col">Tanggal Booking</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {currentPageRows.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.name}</td>
                    <td>
                      <strong className="booking-table-service">{booking.service}</strong>
                      <small>{booking.duration} menit</small>
                      <small>Harga sesuai katalog</small>
                    </td>
                    <td>{booking.complaint || '—'}</td>
                    <td>
                      <span className={`booking-status ${booking.status === 'Dikonfirmasi' ? 'confirmed' : 'pending'}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td>
                      <span>{formatLongBookingDate(booking.date)}</span>
                      <small>{booking.time}</small>
                    </td>
                    <td className="booking-table-action-cell">
                      <div className="booking-row-actions">
                        <button
                          type="button"
                          className="booking-row-menu-button"
                          aria-label={`Aksi booking ${booking.name}`}
                          aria-expanded={activeMenuId === booking.id}
                          onClick={() => setActiveMenuId((current) => (
                            current === booking.id ? null : booking.id
                          ))}
                        >
                          <MoreVertical size={17} />
                        </button>
                        {activeMenuId === booking.id && (
                          <div className="booking-row-menu" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setActiveMenuId(null);
                                onEdit(booking);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setActiveMenuId(null);
                                onOpenDetail(booking);
                              }}
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setActiveMenuId(null);
                                onDeleteRequest(booking);
                              }}
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {currentPageRows.length === 0 && (
                  <tr>
                    <td className="booking-table-empty" colSpan="6">Booking tidak ditemukan.</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="6">
                    <div className="booking-table-footer">
                      <span>
                        Menampilkan {firstVisibleRow}-{lastVisibleRow} dari {filteredBookingRows.length} booking
                      </span>
                      <nav className="booking-pagination" aria-label="Halaman daftar booking">
                        {Array.from({ length: pageCount }, (_, index) => (
                          <button
                            type="button"
                            className={currentPage === index + 1 ? 'active' : ''}
                            aria-current={currentPage === index + 1 ? 'page' : undefined}
                            key={index + 1}
                            onClick={() => setCurrentPage(index + 1)}
                          >
                            {index + 1}
                          </button>
                        ))}
                        <button
                          type="button"
                          aria-label="Halaman berikutnya"
                          disabled={currentPage === pageCount}
                          onClick={() => setCurrentPage((current) => Math.min(current + 1, pageCount))}
                        >
                          <ArrowRight size={14} />
                        </button>
                      </nav>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        {selectedBooking && (
          <BookingDetail
            key={selectedBooking.id}
            booking={selectedBooking}
            services={serviceOptions}
            onClose={onCloseDetail}
            onSave={onSaveDetail}
          />
        )}
      </div>
    </section>
  );
}

export default BookingListPage;
