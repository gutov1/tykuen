import { useState, type FormEvent } from 'react';
import { AppIcon } from '../../components/Icons';
import { REPORT_REASONS } from '../../constants/categories';
import { extractErrorMessage } from '../../lib/format';
import { submitReport } from '../../services/reportsService';
import type { ReportReason } from '../../types/marketplace';

interface ReportModalProps {
  open: boolean;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReportModal({
  open,
  listingId,
  listingTitle,
  reporterId,
  onClose,
  onSubmitted,
}: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('wrong_info');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await submitReport(reporterId, listingId, reason, comment);
      setComment('');
      onSubmitted();
      onClose();
    } catch (caught) {
      setError(extractErrorMessage(caught, 'Не удалось отправить жалобу. Попробуйте позже.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="auth-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
      >
        <button className="auth-close" type="button" aria-label="Закрыть" onClick={onClose}>
          <AppIcon name="close" size={17} />
        </button>
        <div className="eyebrow auth-eyebrow">БЕЗОПАСНОСТЬ СООБЩЕСТВА</div>
        <h2 id="report-title">Пожаловаться</h2>
        <p className="auth-intro">Объявление: «{listingTitle}»</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <fieldset className="report-reasons">
            <legend>Причина жалобы</legend>
            {REPORT_REASONS.map((item) => (
              <label className="report-radio" key={item.value}>
                <input
                  type="radio"
                  name="report-reason"
                  value={item.value}
                  checked={reason === item.value}
                  onChange={() => setReason(item.value)}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </fieldset>

          <label>
            Комментарий (необязательно)
            <textarea
              rows={3}
              maxLength={1000}
              placeholder="Опиши детали, если нужно уточнить причину..."
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Отправка…' : 'Отправить жалобу'}
            <span aria-hidden="true">
              <AppIcon name="arrowUpRight" size={16} />
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
