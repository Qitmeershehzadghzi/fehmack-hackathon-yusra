import { useCallback, useEffect, useState } from 'react';
import { KeyRound, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { bookingApi } from '../../lib/services';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../lib/format';

export default function BookingInnovations({ booking, isCustomer, isProvider }) {
  const toast = useToast();
  const bookingId = booking?._id;
  const status = booking?.status;

  // SecureStart OTP state
  const [otpData, setOtpData] = useState(null);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpVerifiedAt, setOtpVerifiedAt] = useState(booking?.otpVerifiedAt || null);

  // Sahulat Connect Chat state
  const [messages, setMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(true);
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const loadMessages = useCallback(async () => {
    if (!bookingId) return;
    try {
      const list = await bookingApi.listMessages(bookingId);
      setMessages(list);
    } catch {
      // Ignore if unauthorized or empty
    } finally {
      setLoadingChat(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const onChat = (event) => {
      if (String(event.detail?.bookingId || '') === String(bookingId) && event.detail?.message) {
        setMessages((prev) =>
          prev.some((m) => m._id === event.detail.message._id)
            ? prev
            : [...prev, event.detail.message]
        );
      }
    };
    window.addEventListener('sahulat:chat-message', onChat);
    return () => window.removeEventListener('sahulat:chat-message', onChat);
  }, [bookingId]);

  const handleGenerateOtp = async () => {
    setLoadingOtp(true);
    try {
      const res = await bookingApi.getOtp(bookingId);
      setOtpData(res);
      toast.success('SecureStart OTP generated');
    } catch (err) {
      toast.error(err.message || 'Could not generate OTP');
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpInput.trim())) {
      toast.error('Enter the 6-digit OTP from the customer');
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await bookingApi.verifyOtp(bookingId, otpInput.trim());
      setOtpVerifiedAt(res.verifiedAt || new Date().toISOString());
      setOtpInput('');
      toast.success('SecureStart OTP verified! Safe to start service.');
    } catch (err) {
      toast.error(err.message || 'Invalid OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingChat(true);
    try {
      const msg = await bookingApi.sendMessage(bookingId, chatText.trim());
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      setChatText('');
    } catch (err) {
      toast.error(err.message || 'Failed to send message');
    } finally {
      setSendingChat(false);
    }
  };

  const showOtpSection = ['accepted', 'on_the_way'].includes(status);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* SecureStart OTP */}
      <div className="card-base p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            Sahulat SecureStart OTP
          </h3>
          {otpVerifiedAt && <Badge tone="verified">Verified</Badge>}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          In-person arrival verification code so the service starts safely.
        </p>

        {otpVerifiedAt ? (
          <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            Verified at {formatDateTime(otpVerifiedAt)}
          </p>
        ) : !showOtpSection ? (
          <p className="mt-4 text-xs text-slate-400">
            Available when booking status is Accepted or On the way.
          </p>
        ) : isCustomer ? (
          <div className="mt-4 space-y-3">
            {otpData ? (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
                  Share this code with your provider on arrival
                </p>
                <p className="mt-1 font-mono text-3xl font-extrabold tracking-[0.25em] text-teal-950">
                  {otpData.otp}
                </p>
              </div>
            ) : null}
            <Button size="sm" variant="outline" loading={loadingOtp} onClick={handleGenerateOtp}>
              <KeyRound className="h-3.5 w-3.5" />
              {otpData ? 'Regenerate OTP' : 'Show SecureStart OTP'}
            </Button>
          </div>
        ) : isProvider ? (
          <form onSubmit={handleVerifyOtp} className="mt-4 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="input-base font-mono"
            />
            <Button type="submit" size="sm" loading={verifyingOtp}>
              Verify
            </Button>
          </form>
        ) : (
          <p className="mt-4 text-xs text-slate-400">Customer/Provider verification only.</p>
        )}
      </div>

      {/* Sahulat Connect Real-Time Chat */}
      <div className="card-base flex flex-col p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <MessageSquare className="h-4 w-4 text-brand-600" />
          Sahulat Connect (Private Chat)
        </h3>

        <div className="mt-3 max-h-56 flex-1 space-y-2 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-3">
          {loadingChat ? (
            <p className="text-xs text-slate-400">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-xs text-slate-400">
              No messages yet. Start coordinating arrival or service details.
            </p>
          ) : (
            messages.map((m) => (
              <div key={m._id} className="rounded-lg bg-white px-3 py-2 text-xs shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold capitalize text-slate-800">
                    {m.sender?.name || m.senderRole}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatDateTime(m.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{m.text}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Type a message..."
            maxLength={500}
            className="input-base flex-1"
          />
          <Button type="submit" size="sm" loading={sendingChat} disabled={!chatText.trim()}>
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
