
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  LifeBuoy,
  LoaderCircle,
  Send,
  X,
} from "lucide-react";
import {
  getSupportStatus,
  submitSupportRequest,
} from "@/services/common/supportService";

export default function SupportPopup() {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = images.map((image) => URL.createObjectURL(image));

    setImagePreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    description: "",
  });

  useEffect(() => {
    let active = true;

    getSupportStatus()
      .then((status) => {
        if (active) setEnabled(status);
      })
      .catch(() => {
        if (active) setEnabled(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleImageChange = (files: FileList | null) => {
    if (!files) return;

    const selected = Array.from(files);

    if (selected.length + images.length > 3) {
      setError("You can upload a maximum of 3 images.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (
      selected.some(
        (file) =>
          !allowedTypes.includes(file.type) ||
          file.size > 5 * 1024 * 1024,
      )
    ) {
      setError("Use JPG, PNG or WEBP images up to 5 MB each.");
      return;
    }

    setError("");
    setImages((current) => [...current, ...selected]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (form.name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (form.description.trim().length < 10) {
      setError("Please describe your issue in at least 10 characters.");
      return;
    }

    setLoading(true);

    try {
      await submitSupportRequest({
        ...form,
        images,
      });

      setSuccess(true);
      setForm({
        name: "",
        phone: "",
        email: "",
        description: "",
      });
      setImages([]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!enabled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSuccess(false);
          setError("");
        }}
        className="fixed bottom-6 right-5 z-40 flex items-center gap-2 rounded-full bg-(--primary) px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-(--primary-hover) sm:bottom-8 sm:right-8"
      >
        <LifeBuoy size={19} />
        Support
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) {
              setOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-title"
           className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-(--border) bg-(--surface) p-4 text-(--text-primary) shadow-2xl sm:p-5"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={loading}
              aria-label="Close Support"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-(--surface-secondary) text-(--text-secondary) transition hover:text-(--text-primary)"
            >
              <X size={19} />
            </button>

            {success ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-(--surface-secondary) text-(--primary)">
                  <CheckCircle2 size={34} />
                </div>

                <h2 className="mt-5 text-2xl font-bold">
                  Request submitted!
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-(--text-secondary)">
                  Thank you for contacting NexonPod. Our team has received
                  your request.
                </p>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-7 rounded-xl bg-(--primary) px-7 py-3 font-semibold text-white hover:bg-(--primary-hover)"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 pr-9">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
                    <LifeBuoy size={25} />
                  </div>

                  <h2 id="support-title" className="text-2xl font-bold">
                    How can we help?
                  </h2>

                  <p className="mt-1 text-sm text-(--text-secondary)">
                    Share your issue and our team will look into it.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold">
                        Full name
                      </label>
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={form.name}
                        onChange={(event) =>
                          setForm({ ...form, name: event.target.value })
                        }
                        placeholder="Your name"
                        className="w-full rounded-xl border border-(--border) bg-(--background) px-4 py-3 text-sm outline-none focus:border-(--primary)"
                      />
                    </div>

                                        <div>
                      <label className="mb-1.5 block text-sm font-semibold">
                        Phone number
                      </label>

                      <div className="flex items-center rounded-xl border border-(--border) bg-(--background) px-3 transition focus-within:border-(--primary)">
                        <span className="border-r border-(--border) pr-3 text-sm font-medium text-(--text-secondary)">
                          +91
                        </span>

                        <input
                          required
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.phone}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              phone: event.target.value.replace(/\D/g, ""),
                            })
                          }
                          placeholder="10-digit number"
                          className="min-w-0 w-full bg-transparent px-3 py-3 text-sm outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">
                      Email address
                    </label>
                    <input
                      required
                      type="email"
                      maxLength={254}
                      value={form.email}
                      onChange={(event) =>
                        setForm({ ...form, email: event.target.value })
                      }
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-(--border) bg-(--background) px-4 py-3 text-sm outline-none focus:border-(--primary)"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">
                      Describe your issue
                    </label>
                    <textarea
                      required
                      minLength={10}
                      maxLength={3000}
                      rows={3}
                      value={form.description}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          description: event.target.value,
                        })
                      }
                      placeholder="Tell us what happened..."
                      className="w-full resize-y rounded-xl border border-(--border) bg-(--background) px-4 py-3 text-sm outline-none focus:border-(--primary)"
                    />
                    <p className="mt-1 text-right text-xs text-(--text-secondary)">
                      {form.description.length}/3000
                    </p>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-sm font-semibold">
                        Attach images
                      </label>
                      <span className="text-xs text-(--text-secondary)">
                        Optional · {images.length}/3
                      </span>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      hidden
                      onChange={(event) => {
                        handleImageChange(event.target.files);
                        event.target.value = "";
                      }}
                    />

                    <button
                      type="button"
                      disabled={images.length >= 3}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-(--border) bg-(--background) px-4 py-3 text-sm font-medium text-(--text-secondary) transition hover:border-(--primary) hover:text-(--primary) disabled:opacity-50"
                    >
                      <ImagePlus size={18} />
                      Add images
                    </button>

                                        {images.length > 0 && (
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {images.map((image, index) => (
                          <div
                            key={`${image.name}-${index}`}
                            className="relative aspect-square overflow-hidden rounded-xl border border-(--border) bg-(--surface-secondary)"
                          >
                            {imagePreviews[index] && (
                              <img
                                src={imagePreviews[index]}
                                alt={image.name}
                                className="h-full w-full object-cover"
                              />
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setImages((current) =>
                                  current.filter((_, i) => i !== index),
                                )
                              }
                              className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                              aria-label={`Remove ${image.name}`}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--primary) px-5 py-3.5 text-sm font-bold text-white transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <LoaderCircle size={18} className="animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={17} />
                        Submit request
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-(--text-secondary)">
                    Your information will be used to respond to your Support
                    request.
                  </p>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
