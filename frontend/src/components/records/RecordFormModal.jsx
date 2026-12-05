import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import api, { resolveAssetUrl } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  title: '',
  description: '',
  category: 'General',
  status: 'active',
  priority: 'medium',
  price: 0,
  tags: '',
  image: '',
};

export default function RecordFormModal({ open, onClose, item, options, onSaved }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      item
        ? {
            title: item.title || '',
            description: item.description || '',
            category: item.category || 'General',
            status: item.status || 'active',
            priority: item.priority || 'medium',
            price: item.price ?? 0,
            tags: (item.tags || []).join(', '),
            image: item.image || '',
          }
        : EMPTY
    );
  }, [open, item]);

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const body = new FormData();
    body.append('file', file);

    setUploading(true);
    try {
      const res = await api.post('/upload', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, image: res.data.url }));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.title.trim().length < 2) {
      setError('Title must be at least 2 characters');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim() || 'General',
      status: form.status,
      priority: form.priority,
      price: Number(form.price) || 0,
      image: form.image.trim(),
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 10),
    };

    setSaving(true);
    try {
      if (item) {
        await api.patch(`/items/${item._id}`, payload);
        toast.success('Record updated');
      } else {
        await api.post('/items', payload);
        toast.success('Record created');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.details?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? () => {} : onClose}
      title={item ? 'Edit record' : 'New record'}
      description="Fields are generic — rename them to fit your domain."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <Input
          id="title"
          label="Title"
          required
          placeholder="e.g. Intro to React course"
          value={form.title}
          onChange={set('title')}
        />

        <Textarea
          id="description"
          label="Description"
          rows={3}
          placeholder="A short summary..."
          value={form.description}
          onChange={set('description')}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="category"
            label="Category"
            list="category-options"
            placeholder="General"
            value={form.category}
            onChange={set('category')}
          />
          <datalist id="category-options">
            {(options?.categories || []).map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>

          <Input
            id="price"
            label="Price / Amount"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={set('price')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select id="status" label="Status" value={form.status} onChange={set('status')}>
            {(options?.statuses || ['active', 'pending', 'completed', 'archived']).map((status) => (
              <option key={status} value={status} className="capitalize">
                {status}
              </option>
            ))}
          </Select>

          <Select id="priority" label="Priority" value={form.priority} onChange={set('priority')}>
            {(options?.priorities || ['low', 'medium', 'high']).map((priority) => (
              <option key={priority} value={priority} className="capitalize">
                {priority}
              </option>
            ))}
          </Select>
        </div>

        <Input
          id="tags"
          label="Tags"
          placeholder="react, course, beginner"
          hint="Comma separated, up to 10 tags"
          value={form.tags}
          onChange={set('tags')}
        />

        {/* Image */}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-slate-700">Image</span>
          <div className="flex items-center gap-3">
            {form.image ? (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                <img src={resolveAssetUrl(form.image)} alt="Preview" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, image: '' }))}
                  className="absolute right-0 top-0 rounded-bl bg-slate-900/70 p-0.5 text-white"
                  aria-label="Remove image"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : null}

            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              {uploading ? 'Uploading...' : 'Upload image'}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
            />
            <div className="flex-1">
              <Input
                id="image"
                placeholder="or paste an image URL"
                value={form.image}
                onChange={set('image')}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {item ? 'Save changes' : 'Create record'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
