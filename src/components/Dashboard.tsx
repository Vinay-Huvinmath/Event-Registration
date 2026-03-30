import React, { useState, useEffect } from 'react';
import { db, collection, query, where, onSnapshot, doc, setDoc, Timestamp, updateDoc, getDoc } from '../firebase';
import { UserProfile, Event, Registration } from '../types';
import { Plus, Calendar, Users, MapPin, ArrowRight, School, Search, Filter, Tag, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

interface DashboardProps {
  user: UserProfile;
}

export default function Dashboard({ user }: DashboardProps) {
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    category: 'Tech',
    capacity: 50
  });
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    category: 'Tech',
    capacity: 50
  });

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    // Fetch events
    const eventsQuery = user.role === 'organizer'
      ? query(collection(db, 'events'), where('organizerId', '==', user.uid))
      : query(collection(db, 'events'));

    const unsubscribeEvents = onSnapshot(eventsQuery, (snapshot) => {
      const eventList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
      setEvents(eventList);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'events');
    });

    // Fetch registrations if student
    let unsubscribeRegs = () => {};
    if (user.role === 'student') {
      const regsQuery = query(collection(db, 'registrations'), where('studentId', '==', user.uid));
      unsubscribeRegs = onSnapshot(regsQuery, (snapshot) => {
        const regList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Registration));
        setRegistrations(regList);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, 'registrations');
      });
    }

    return () => {
      unsubscribeEvents();
      unsubscribeRegs();
    };
  }, [user.uid, user.role]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const eventId = doc(collection(db, 'events')).id;
    const eventData: Event = {
      id: eventId,
      title: newEvent.title,
      description: newEvent.description,
      organizerId: user.uid,
      organizerName: user.displayName || 'Anonymous',
      date: Timestamp.fromDate(new Date(newEvent.date)),
      location: newEvent.location,
      category: newEvent.category,
      capacity: Number(newEvent.capacity),
      registeredCount: 0,
      createdAt: Timestamp.now()
    };

    try {
      await setDoc(doc(db, 'events', eventId), eventData);
      setShowCreateModal(false);
      setNewEvent({ title: '', description: '', date: '', location: '', category: 'Tech', capacity: 50 });
      setNotification({ type: 'success', message: 'Event created successfully!' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `events/${eventId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (event: Event) => {
    setEditingEvent(event);
    const date = new Date(event.date.seconds * 1000);
    const formattedDate = date.toISOString().slice(0, 16);
    
    setEditForm({
      title: event.title,
      description: event.description || '',
      date: formattedDate,
      location: event.location,
      category: event.category,
      capacity: event.capacity
    });
    setShowEditModal(true);
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editForm.title.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'events', editingEvent.id), {
        title: editForm.title,
        description: editForm.description,
        date: Timestamp.fromDate(new Date(editForm.date)),
        location: editForm.location,
        category: editForm.category,
        capacity: Number(editForm.capacity)
      });
      setShowEditModal(false);
      setEditingEvent(null);
      setNotification({ type: 'success', message: 'Event updated successfully!' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${editingEvent.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (event: Event) => {
    if (user.role !== 'student' || isSubmitting) return;
    
    const isAlreadyRegistered = registrations.some(r => r.eventId === event.id && r.status !== 'cancelled');
    if (isAlreadyRegistered) return;

    if (event.registeredCount >= event.capacity) {
      setNotification({ type: 'error', message: 'This event is already full!' });
      return;
    }

    setIsSubmitting(true);
    const regId = `${user.uid}_${event.id}`;
    const registration: Registration = {
      id: regId,
      eventId: event.id,
      studentId: user.uid,
      studentName: user.displayName || 'Anonymous',
      studentEmail: user.email,
      status: 'confirmed',
      createdAt: Timestamp.now()
    };

    try {
      await setDoc(doc(db, 'registrations', regId), registration);
      await updateDoc(doc(db, 'events', event.id), {
        registeredCount: event.registeredCount + 1
      });
      setNotification({ type: 'success', message: 'Successfully registered for event!' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `registrations/${regId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRegistered = (eventId: string) => {
    return registrations.some(r => r.eventId === eventId && r.status === 'confirmed');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Notifications */}
      <div className="fixed top-24 right-4 z-[110] space-y-4">
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={cn(
                "p-4 rounded-2xl shadow-xl border flex items-center gap-3 min-w-[300px]",
                notification.type === 'success' ? "bg-green-50 border-green-100 text-green-800" : "bg-red-50 border-red-100 text-red-800"
              )}
            >
              {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              <span className="font-bold">{notification.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight mb-2">
            Welcome back, {user.displayName?.split(' ')[0]}!
          </h1>
          <p className="text-slate-600 text-lg font-medium">
            {user.role === 'organizer' 
              ? "Manage your events and track registrations." 
              : "Discover and register for upcoming campus events."}
          </p>
        </div>
        
        {user.role === 'organizer' && (
          <button 
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 bg-primary text-white px-6 py-3.5 rounded-2xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          >
            <Plus className="w-5 h-5" />
            Create New Event
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <StatCard 
          icon={<Calendar className="w-6 h-6 text-blue-600" />} 
          label={user.role === 'organizer' ? "My Events" : "Available Events"} 
          value={events.length.toString()} 
          color="blue"
        />
        <StatCard 
          icon={<Users className="w-6 h-6 text-purple-600" />} 
          label={user.role === 'organizer' ? "Total Registrations" : "My Registrations"} 
          value={user.role === 'organizer' 
            ? events.reduce((acc, e) => acc + e.registeredCount, 0).toString()
            : registrations.filter(r => r.status === 'confirmed').length.toString()} 
          color="purple"
        />
        <StatCard 
          icon={<Tag className="w-6 h-6 text-orange-600" />} 
          label="Categories" 
          value={new Set(events.map(e => e.category)).size.toString()} 
          color="orange"
        />
      </div>

      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-slate-900">
          {user.role === 'organizer' ? "Your Organized Events" : "Explore Events"}
        </h2>
        <div className="flex items-center gap-2">
          <button className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all">
            <Filter className="w-5 h-5" />
          </button>
          <button className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all">
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-slate-100 animate-pulse h-64 rounded-3xl border border-slate-200"></div>
          ))}
        </div>
      ) : events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group bg-white border border-slate-200 rounded-3xl p-6 hover:shadow-2xl hover:shadow-slate-200/50 transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-primary/10 group-hover:bg-primary transition-all"></div>
              
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:bg-primary/10 transition-all">
                  <Calendar className="w-7 h-7 text-slate-500 group-hover:text-primary" />
                </div>
                <div className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wider">
                  {event.category}
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-primary transition-all">
                {event.title}
              </h3>
              <p className="text-slate-600 text-sm mb-6 line-clamp-2 leading-relaxed font-medium">
                {event.description || "Join us for this amazing event on campus!"}
              </p>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                  <MapPin className="w-4 h-4" />
                  {event.location}
                </div>
                <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                  <Users className="w-4 h-4" />
                  {event.registeredCount} / {event.capacity} Registered
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-100">
                <div className="text-xs text-slate-400 font-bold uppercase">
                  {new Date(event.date.seconds * 1000).toLocaleDateString()}
                </div>
                
                {user.role === 'student' ? (
                  isRegistered(event.id) ? (
                    <div className="flex items-center gap-1 text-green-600 text-sm font-bold">
                      <CheckCircle className="w-4 h-4" /> Registered
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleRegister(event)}
                      disabled={event.registeredCount >= event.capacity || isSubmitting}
                      className="flex items-center gap-1 text-primary text-sm font-bold hover:translate-x-1 transition-all disabled:text-slate-400 disabled:translate-x-0"
                    >
                      {event.registeredCount >= event.capacity ? "Full" : "Register Now"} <ArrowRight className="w-4 h-4" />
                    </button>
                  )
                ) : (
                  <button 
                    onClick={() => handleEditClick(event)}
                    className="flex items-center gap-1 text-primary text-sm font-bold hover:translate-x-1 transition-all"
                  >
                    Edit Event <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-20 text-center">
          <div className="w-20 h-20 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-6">
            <Calendar className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No events found</h3>
          <p className="text-slate-500 mb-8 max-w-sm mx-auto leading-relaxed">
            {user.role === 'organizer' 
              ? "Start by creating your first event to get the community together." 
              : "There are no upcoming events at the moment. Check back later!"}
          </p>
          {user.role === 'organizer' && (
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-white border border-slate-200 text-slate-900 px-6 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-all shadow-sm"
            >
              Create Event
            </button>
          )}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold mb-6">Create New Event</h2>
            <form onSubmit={handleCreateEvent} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Event Title</label>
                <input 
                  type="text" 
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                  placeholder="e.g. Annual Tech Symposium"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                  <select 
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({...newEvent, category: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  >
                    <option>Tech</option>
                    <option>Cultural</option>
                    <option>Sports</option>
                    <option>Workshop</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Location</label>
                  <input 
                    type="text" 
                    value={newEvent.location}
                    onChange={(e) => setNewEvent({...newEvent, location: e.target.value})}
                    placeholder="e.g. Auditorium A"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Capacity</label>
                  <input 
                    type="number" 
                    value={newEvent.capacity}
                    onChange={(e) => setNewEvent({...newEvent, capacity: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                <textarea 
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                  placeholder="Tell students what this event is about..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none h-32 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-3.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-primary text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Event
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Event Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold mb-6">Edit Event</h2>
            <form onSubmit={handleUpdateEvent} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Event Title</label>
                <input 
                  type="text" 
                  value={editForm.title}
                  onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                  placeholder="e.g. Annual Tech Symposium"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={editForm.date}
                    onChange={(e) => setEditForm({...editForm, date: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                  <select 
                    value={editForm.category}
                    onChange={(e) => setEditForm({...editForm, category: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  >
                    <option>Tech</option>
                    <option>Cultural</option>
                    <option>Sports</option>
                    <option>Workshop</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Location</label>
                  <input 
                    type="text" 
                    value={editForm.location}
                    onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                    placeholder="e.g. Auditorium A"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Capacity</label>
                  <input 
                    type="number" 
                    value={editForm.capacity}
                    onChange={(e) => setEditForm({...editForm, capacity: Number(e.target.value)})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                <textarea 
                  value={editForm.description}
                  onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                  placeholder="Tell students what this event is about..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none h-32 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingEvent(null);
                  }}
                  className="flex-1 px-6 py-3.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-primary text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600"
  }[color as 'blue' | 'purple' | 'orange'];

  return (
    <div className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center gap-5 shadow-sm hover:shadow-md transition-all">
      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", colorClasses)}>
        {icon}
      </div>
      <div>
        <div className="text-3xl font-bold text-slate-900 tracking-tight">{value}</div>
        <div className="text-sm font-medium text-slate-400">{label}</div>
      </div>
    </div>
  );
}
