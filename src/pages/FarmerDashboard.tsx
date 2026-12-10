import React, { useState } from 'react';
import { VirtualWaitingRoom } from '../components/VirtualWaitingRoom';
import { CapacitySlotBooker, type BookingSuccessData } from '../components/CapacitySlotBooker';
import { MapPin, FileText, CheckCircle2, PhoneCall, Download } from 'lucide-react';
import { downloadBookingAcknowledgement } from '../utils/acknowledgementSlip';
import {
  useAgriFlowRealtime,
  type LiveCallPayload,
  type RealtimeBookingPayload,
} from '../hooks/useAgriFlowRealtime';

export const FarmerDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'TOKEN' | 'BOOK' | 'CENTRES' | 'TIMELINE'>('TOKEN');
  const [travelMode, setTravelMode] = useState('bike');
  const [activeToken, setActiveToken] = useState('A124');
  const [centreName, setCentreName] = useState('Kembhavi Procurement Centre');
  const [recommendedDeparture, setRecommendedDeparture] = useState('10:12 AM');
  const [processingWindow, setProcessingWindow] = useState('10:58 AM – 11:20 AM');
  const [lastBookingInfo, setLastBookingInfo] = useState<BookingSuccessData | null>(null);
  const [liveCallStatus, setLiveCallStatus] = useState<LiveCallPayload | null>(null);

  useAgriFlowRealtime((event) => {
    if (event.type === 'CALL_STARTED' || event.type === 'CALL_STEP' || event.type === 'CALL_STATUS') {
      const call = event.payload as LiveCallPayload;
      setLiveCallStatus(call.callStatus === 'in-progress' ? call : null);
    } else if (event.type === 'BOOKING_CREATED') {
      const booking = event.payload as RealtimeBookingPayload;
      setActiveToken(booking.tokenNumber);
      setRecommendedDeparture(booking.recommendedDepartureTime || '10:12 AM');
      setProcessingWindow(booking.slotWindow ? `${booking.slotWindow} Window` : '10:00 – 11:00 AM Window');
      if (booking.travelMode) setTravelMode(booking.travelMode);
      setLastBookingInfo({
        tokenNumber: booking.tokenNumber,
        slotTime: booking.slotWindow || '10:00 – 11:00',
        recommendedDeparture: booking.recommendedDepartureTime || '10:12 AM',
        crop: booking.crop,
        quantity: booking.expectedQuantity,
        channel: booking.bookingChannel === 'CALL_IVR' ? 'CALL_IVR' : 'APP',
        travelMode: booking.travelMode || 'bike',
        centreName,
        phone: booking.callerPhone,
      });
    }
  });

  const centres = [
    { name: 'Kembhavi Procurement Centre', distance: '18 km', queue: 46, eta: '38m', cap: '86%', status: 'HIGH_LOAD' },
    { name: 'Shorapur Hub', distance: '24 km', queue: 14, eta: '28m', cap: '38%', status: 'NORMAL' },
    { name: 'Shahapur Central Mandi', distance: '31 km', queue: 31, eta: '1h 06m', cap: '64%', status: 'MODERATE' },
  ];

  const mockSlots = [
    { id: 's1', startTime: '08:00', endTime: '09:00', maxCapacityQtl: 100, bookedCapacityQtl: 95 },
    { id: 's2', startTime: '09:00', endTime: '10:00', maxCapacityQtl: 100, bookedCapacityQtl: 100 },
    { id: 's3', startTime: '10:00', endTime: '11:00', maxCapacityQtl: 100, bookedCapacityQtl: 82 },
    { id: 's4', startTime: '11:00', endTime: '12:00', maxCapacityQtl: 100, bookedCapacityQtl: 40 },
  ];

  const timelineSteps = [
    { title: 'Farmer Registration', desc: 'FRUITS ID: FAR-KAR-89210', completed: true, time: 'Sep 18, 04:30 PM' },
    {
      title: 'Capacity-Aware Slot Booked',
      desc: `Token ${activeToken} | ${lastBookingInfo ? `${lastBookingInfo.channel === 'CALL_IVR' ? 'Phone IVR' : 'App'} Booking` : 'Window: 10:00-11:00 AM'}`,
      completed: true,
      time: 'Today, 08:15 AM'
    },
    {
      title: 'Virtual Waiting Room Active',
      desc: `Leave-home departure time: ${recommendedDeparture}`,
      completed: true,
      current: true
    },
    { title: 'Quality Verification', desc: 'Moisture & grain purity inspection', completed: false },
    { title: 'Digital Weighbridge', desc: 'Gross & Tare weighing', completed: false },
    { title: 'Procurement Receipt & DBT', desc: 'Direct Benefit Transfer payout', completed: false },
  ];

  const handleBookingComplete = (booking: BookingSuccessData) => {
    setActiveToken(booking.tokenNumber);
    setRecommendedDeparture(booking.recommendedDeparture);
    setProcessingWindow(`${booking.slotTime} Window`);
    setTravelMode(booking.travelMode);
    if (booking.centreName) setCentreName(booking.centreName);
    setLastBookingInfo(booking);

    // Switch to Virtual Waiting Room to show the new token
    setTimeout(() => {
      setActiveTab('TOKEN');
    }, 800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {liveCallStatus && (
        <div className="bg-amber-950/80 border border-amber-500 rounded-xl p-3 text-xs text-amber-100 flex items-center justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-amber-400 animate-bounce shrink-0" />
            Live Phone Call Active ({liveCallStatus.callerPhone}) • Step:{' '}
            <strong className="font-mono text-amber-300">{liveCallStatus.step}</strong>
          </span>
          <span className="text-[10px] font-mono text-amber-300">{liveCallStatus.provider}</span>
        </div>
      )}

      {/* Top Notification Banner if newly booked */}
      {lastBookingInfo && (
        <div className="bg-emerald-950/80 border border-emerald-500 rounded-xl p-3 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2 shadow-lg">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            Confirmed: <strong>Token {lastBookingInfo.tokenNumber}</strong> booked via{' '}
            <strong className="text-amber-400">{lastBookingInfo.channel === 'CALL_IVR' ? 'Toll-Free Call (IVR)' : 'App'}</strong> for{' '}
            {lastBookingInfo.crop} ({lastBookingInfo.quantity} qtl).
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void downloadBookingAcknowledgement({
                  tokenNumber: lastBookingInfo.tokenNumber,
                  centreName: lastBookingInfo.centreName || centreName,
                  crop: lastBookingInfo.crop,
                  quantity: lastBookingInfo.quantity,
                  slotTime: lastBookingInfo.slotTime,
                  recommendedDeparture: lastBookingInfo.recommendedDeparture,
                  travelMode: lastBookingInfo.travelMode,
                  channel: lastBookingInfo.channel,
                  phone: lastBookingInfo.phone,
                })
              }
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-3 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Acknowledgement
            </button>
            <button
              onClick={() => setLastBookingInfo(null)}
              className="text-emerald-400 hover:text-white text-xs font-mono ml-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-[#12201c] p-1.5 rounded-2xl border border-emerald-900/60 flex items-center justify-between text-xs font-semibold">
        <button
          onClick={() => setActiveTab('TOKEN')}
          className={`flex-1 py-2.5 rounded-xl transition-all ${
            activeTab === 'TOKEN' ? 'bg-emerald-600 text-white shadow-md font-bold' : 'text-emerald-300 hover:text-white'
          }`}
        >
          My Token & Queue ({activeToken})
        </button>
        <button
          onClick={() => setActiveTab('BOOK')}
          className={`flex-1 py-2.5 rounded-xl transition-all ${
            activeTab === 'BOOK' ? 'bg-emerald-600 text-white shadow-md font-bold' : 'text-emerald-300 hover:text-white'
          }`}
        >
          Book Slot (App / Call)
        </button>
        <button
          onClick={() => setActiveTab('CENTRES')}
          className={`flex-1 py-2.5 rounded-xl transition-all ${
            activeTab === 'CENTRES' ? 'bg-emerald-600 text-white shadow-md font-bold' : 'text-emerald-300 hover:text-white'
          }`}
        >
          Find Centres
        </button>
        <button
          onClick={() => setActiveTab('TIMELINE')}
          className={`flex-1 py-2.5 rounded-xl transition-all ${
            activeTab === 'TIMELINE' ? 'bg-emerald-600 text-white shadow-md font-bold' : 'text-emerald-300 hover:text-white'
          }`}
        >
          Timeline
        </button>
      </div>

      {activeTab === 'TOKEN' && (
        <VirtualWaitingRoom
          tokenNumber={activeToken}
          centreName={centreName}
          queuePosition={7}
          totalWaiting={46}
          estimatedWaitMinutes={38}
          recommendedDeparture={recommendedDeparture}
          processingWindow={processingWindow}
          travelMode={travelMode}
          crop={lastBookingInfo?.crop || 'Wheat'}
          quantity={lastBookingInfo?.quantity || 35}
          channel={lastBookingInfo?.channel || 'APP'}
          phone={lastBookingInfo?.phone}
          onTravelModeChange={setTravelMode}
        />
      )}

      {activeTab === 'BOOK' && (
        <div className="space-y-4">
          <CapacitySlotBooker
            slots={mockSlots}
            expectedQuantityQtl={35}
            onSelectSlot={(slotId) => console.log('Selected slot:', slotId)}
            onBookingComplete={handleBookingComplete}
          />
        </div>
      )}

      {activeTab === 'CENTRES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              AUTHORIZED PROCUREMENT CENTRES
            </h3>
            <span className="text-xs text-emerald-300">Yadgir District</span>
          </div>

          <div className="space-y-3">
            {centres.map((c, idx) => (
              <div key={idx} className="glass-panel p-4 rounded-xl border border-emerald-900/50 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{c.name}</h4>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                      c.status === 'HIGH_LOAD' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-300/80 mt-1">
                    Distance: <strong className="text-white">{c.distance}</strong> | Live Queue: <strong className="text-white">{c.queue} farmers</strong>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs text-emerald-400 font-mono block font-bold">ETA ~{c.eta}</span>
                  <span className="text-[10px] text-emerald-300/80 font-mono">Cap: {c.cap}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'TIMELINE' && (
        <div className="glass-panel rounded-2xl p-6 border border-emerald-900/50 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            FARMER PROCUREMENT TIMELINE (TOKEN {activeToken})
          </h3>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-800">
            {timelineSteps.map((step, idx) => (
              <div key={idx} className="relative">
                <div className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full border flex items-center justify-center text-[10px] ${
                  step.completed
                    ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                    : 'bg-[#0b1311] border-emerald-800 text-emerald-600'
                }`}>
                  {step.completed ? '✓' : idx + 1}
                </div>

                <div>
                  <h4 className={`text-xs font-bold ${step.current ? 'text-amber-400' : 'text-white'}`}>{step.title}</h4>
                  <p className="text-xs text-emerald-300/80 mt-0.5">{step.desc}</p>
                  {step.time && <span className="text-[10px] text-emerald-400 font-mono block mt-1">{step.time}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
