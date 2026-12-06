import { useState } from 'react';
import { Star } from 'lucide-react';
import Button from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { bookingApi } from '../../lib/services';
import { formatDateTime } from '../../lib/format';

function Stars({ value, onChange, readOnly = false, size = 'h-5 w-5' }) {
  return (
    <div className="flex items-center gap-1" role={readOnly ? 'img' : 'radiogroup'} aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          aria-checked={value === star}
          role={readOnly ? undefined : 'radio'}
          onClick={() => onChange?.(star)}
          className={readOnly ? 'cursor-default' : 'cursor-pointer transition hover:scale-110'}
        >
          <Star
            className={`${size} ${
              star <= value ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-slate-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

/**
 * Reviews are only accepted by POST /bookings/:id/review for a completed
 * booking, once per booking. The API remains the source of truth for both rules.
 */
export default function ReviewForm({ bookingId, existingReview, onSubmitted }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (existingReview) {
    return (
      <div className="card-base p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Your review</h2>
          <span className="text-xs text-slate-400">{formatDateTime(existingReview.createdAt)}</span>
        </div>
        <div className="mt-2">
          <Stars value={existingReview.rating} readOnly size="h-4 w-4" />
        </div>
        {existingReview.comment && (
          <p className="mt-2 text-sm text-slate-600">{existingReview.comment}</p>
        )}
        <p className="mt-2 text-xs text-slate-400">Stored by the Sahulat API for this booking.</p>
      </div>
    );
  }

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const review = await bookingApi.review(bookingId, { rating, comment: comment.trim() });
      toast.success('Thanks — your review is published');
      onSubmitted?.(review);
    } catch (err) {
      if (err.status === 409) {
        toast.info(err.message || 'This booking already has a review');
      } else {
        toast.error(err.message || 'Could not submit your review');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="card-base p-5">
      <h2 className="text-sm font-bold text-slate-900">Rate this service</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Reviews are allowed once the booking is Completed and appear publicly on the service page.
      </p>

      <div className="mt-3">
        <Stars value={rating} onChange={setRating} />
      </div>

      <label htmlFor="review-comment" className="mt-3 block text-xs font-semibold text-slate-700">
        Comment (optional)
      </label>
      <textarea
        id="review-comment"
        rows={3}
        maxLength={500}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="How was the visit, punctuality and quality of work?"
        className="input-base mt-1 resize-none"
      />

      <div className="mt-3 flex justify-end">
        <Button type="submit" size="sm" loading={submitting}>
          Submit review
        </Button>
      </div>
    </form>
  );
}
