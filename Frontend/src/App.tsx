import { useEffect, useMemo, useState } from 'react';
import './App.css';

interface Event {
  id: number;
  title: string;
  description: string | null;
  event_date: string;
}

interface ValidationErrors {
  [key: string]: string[];
}

interface Notice {
  type: 'success' | 'error';
  text: string;
}

const API_URL = 'http://127.0.0.1:8000/api/events';

// Small inline SVG icons (no extra dependencies)
const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const PencilIcon = () => (
  <svg {...iconProps}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

const TrashIcon = () => (
  <svg {...iconProps}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

const CheckIcon = () => (
  <svg {...iconProps}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const CloseIcon = () => (
  <svg {...iconProps}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// Parses "YYYY-MM-DD" (or an ISO string) as a local date so the day never shifts by timezone.
function parseDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');

  // null = creating a new event, number = editing the event with that id
  const [editingId, setEditingId] = useState<number | null>(null);

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete uses a two-step confirm: first click asks, second click deletes
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const isEditing = editingId !== null;

  // GET: Retrieve all events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch(API_URL, {
          headers: { Accept: 'application/json' },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch events');
        }

        const data: Event[] = await response.json();
        setEvents(data);
      } catch (error) {
        console.error('Error fetching events:', error);
        setLoadError(true);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setEventDate('');
    setEditingId(null);
    setErrors({});
  };

  // Load an existing event into the form
  const startEdit = (event: Event) => {
    setEditingId(event.id);
    setTitle(event.title);
    setDescription(event.description ?? '');
    setEventDate(event.event_date.slice(0, 10));
    setErrors({});
    setNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    resetForm();
    setNotice(null);
  };

  // POST: Create a new event / PUT: Update an existing event
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErrors({});
    setNotice(null);
    setIsSubmitting(true);

    const url = isEditing ? `${API_URL}/${editingId}` : API_URL;

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          title,
          description,
          event_date: eventDate,
        }),
      });

      const data = await response.json();

      // Handle Laravel validation errors
      if (response.status === 422) {
        setErrors(data.errors);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save event');
      }

      // Update local React state
      if (isEditing) {
        setEvents((previousEvents) =>
          previousEvents.map((event) => (event.id === editingId ? data : event))
        );
      } else {
        setEvents((previousEvents) => [...previousEvents, data]);
      }

      resetForm();

      setNotice({
        type: 'success',
        text: isEditing ? 'Event updated successfully.' : 'Event created successfully.',
      });
    } catch (error) {
      console.error('Error saving event:', error);
      setNotice({
        type: 'error',
        text: 'The event could not be saved. Check your connection and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // DELETE: Remove an event
  const handleDelete = async (id: number) => {
    setDeletingId(id);
    setNotice(null);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });

      // Laravel usually returns 204 No Content, so don't parse a body
      if (!response.ok) {
        throw new Error('Failed to delete event');
      }

      setEvents((previousEvents) => previousEvents.filter((event) => event.id !== id));

      // If the deleted event was open in the form, clear it
      if (editingId === id) {
        resetForm();
      }

      setNotice({ type: 'success', text: 'Event deleted.' });
    } catch (error) {
      console.error('Error deleting event:', error);
      setNotice({
        type: 'error',
        text: 'The event could not be deleted. Check your connection and try again.',
      });
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  // Soonest first, without mutating state
  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => parseDate(a.event_date).getTime() - parseDate(b.event_date).getTime()
      ),
    [events]
  );

  const fieldError = (name: string) => errors[name]?.[0];

  return (
    <div className="app">
      <header className="app-header">
        <h1>Campus Events</h1>
        <p>Plan what’s happening on campus and keep everyone in the loop.</p>
      </header>

      <main className="layout">
        {/* ---------- Create / edit form ---------- */}
        <section className="panel form-panel" aria-labelledby="form-heading">
          <h2 id="form-heading">{isEditing ? 'Edit event' : 'Create event'}</h2>

          <form onSubmit={handleSubmit} noValidate>
            <div className={`field ${fieldError('title') ? 'has-error' : ''}`}>
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                value={title}
                placeholder="e.g. Freshmen Orientation"
                aria-invalid={!!fieldError('title')}
                onChange={(e) => setTitle(e.target.value)}
              />
              {errors.title?.map((error, index) => (
                <p key={index} className="field-error">
                  {error}
                </p>
              ))}
            </div>

            <div className={`field ${fieldError('description') ? 'has-error' : ''}`}>
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                rows={4}
                value={description}
                placeholder="What should attendees know?"
                aria-invalid={!!fieldError('description')}
                onChange={(e) => setDescription(e.target.value)}
              />
              {errors.description?.map((error, index) => (
                <p key={index} className="field-error">
                  {error}
                </p>
              ))}
            </div>

            <div className={`field ${fieldError('event_date') ? 'has-error' : ''}`}>
              <label htmlFor="event_date">Event date</label>
              <input
                id="event_date"
                type="date"
                value={eventDate}
                aria-invalid={!!fieldError('event_date')}
                onChange={(e) => setEventDate(e.target.value)}
              />
              {errors.event_date?.map((error, index) => (
                <p key={index} className="field-error">
                  {error}
                </p>
              ))}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Saving…'
                  : isEditing
                    ? 'Save changes'
                    : 'Create event'}
              </button>

              {isEditing && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelEdit}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
              )}
            </div>

            {notice && (
              <p className={`notice notice-${notice.type}`} role="status">
                {notice.text}
              </p>
            )}
          </form>
        </section>

        {/* ---------- Event list ---------- */}
        <section className="list-panel" aria-labelledby="list-heading">
          <div className="list-heading">
            <h2 id="list-heading">Upcoming events</h2>
            {!isLoading && !loadError && (
              <span className="count">
                {events.length} {events.length === 1 ? 'event' : 'events'}
              </span>
            )}
          </div>

          {isLoading && <p className="state-message">Loading events…</p>}

          {loadError && (
            <p className="state-message state-error">
              Events couldn’t be loaded. Make sure the API is running at {API_URL}, then
              refresh the page.
            </p>
          )}

          {!isLoading && !loadError && events.length === 0 && (
            <p className="state-message">
              No events yet. Use the form to add the first one.
            </p>
          )}

          <ul className="events">
            {sortedEvents.map((event) => {
              const date = parseDate(event.event_date);
              return (
                <li
                  key={event.id}
                  className={`event ${editingId === event.id ? 'is-editing' : ''}`}
                >
                  <time className="date-tile" dateTime={event.event_date.slice(0, 10)}>
                    <span className="date-day">{date.getDate()}</span>
                    <span className="date-month">
                      {date.toLocaleDateString('en-US', { month: 'short' })}
                    </span>
                  </time>

                  <div className="event-body">
                    <h3>{event.title}</h3>
                    {event.description && <p>{event.description}</p>}
                    <p className="event-meta">
                      {date.toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="event-actions">
                    {confirmDeleteId === event.id ? (
                      <>
                        <button
                          type="button"
                          className="btn-edit icon-btn btn-danger"
                          onClick={() => handleDelete(event.id)}
                          disabled={deletingId === event.id}
                          aria-label={`Confirm delete ${event.title}`}
                          title="Confirm delete"
                        >
                          <CheckIcon />
                        </button>
                        <button
                          type="button"
                          className="btn-edit icon-btn"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === event.id}
                          aria-label="Cancel delete"
                          title="Cancel"
                        >
                          <CloseIcon />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`btn-edit icon-btn ${editingId === event.id ? 'is-active' : ''
                            }`}
                          onClick={() => startEdit(event)}
                          aria-label={`Edit ${event.title}`}
                          title="Edit"
                          disabled={isSubmitting}
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          className="btn-edit icon-btn btn-delete"
                          onClick={() => setConfirmDeleteId(event.id)}
                          aria-label={`Delete ${event.title}`}
                          title="Delete"
                          disabled={isSubmitting}
                        >
                          <TrashIcon />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default App;