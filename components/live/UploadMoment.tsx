"use client";

import {
  ChangeEvent,
  useRef,
  useState,
} from "react";

import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Upload,
  Video,
  X,
} from "lucide-react";

import {
  createPublicSupabaseClient,
} from "@/lib/supabase/public-client";

type UploadMomentProps = {
  eventId?: string | null;
};

function getExtension(
  file: File,
) {
  const fromName =
    file.name
      .split(".")
      .pop()
      ?.toLowerCase();

  if (
    fromName &&
    fromName.length <= 5
  ) {
    return fromName;
  }

  if (
    file.type ===
    "image/jpeg"
  ) {
    return "jpg";
  }

  if (
    file.type ===
    "image/png"
  ) {
    return "png";
  }

  if (
    file.type ===
    "image/webp"
  ) {
    return "webp";
  }

  if (
    file.type ===
    "video/mp4"
  ) {
    return "mp4";
  }

  return "bin";
}

export default function UploadMoment({
  eventId,
}: UploadMomentProps) {
  const inputRef =
    useRef<HTMLInputElement>(
      null,
    );

  const [
    file,
    setFile,
  ] =
    useState<File | null>(
      null,
    );

  const [
    previewUrl,
    setPreviewUrl,
  ] =
    useState<string | null>(
      null,
    );

  const [
    guestName,
    setGuestName,
  ] = useState("");

  const [
    caption,
    setCaption,
  ] = useState("");

  const [
    uploading,
    setUploading,
  ] = useState(false);

  const [
    submitted,
    setSubmitted,
  ] = useState(false);

  const [
    error,
    setError,
  ] =
    useState<string | null>(
      null,
    );

  function resetFile() {
    if (previewUrl) {
      URL.revokeObjectURL(
        previewUrl,
      );
    }

    setFile(null);
    setPreviewUrl(null);

    if (inputRef.current) {
      inputRef.current.value =
        "";
    }
  }

  function chooseFile(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const selected =
      event.target.files?.[0];

    if (!selected) {
      return;
    }

    setError(null);
    setSubmitted(false);

    const isImage =
      selected.type.startsWith(
        "image/",
      );

    const isVideo =
      selected.type.startsWith(
        "video/",
      );

    if (
      !isImage &&
      !isVideo
    ) {
      setError(
        "Please choose a photo or video.",
      );
      return;
    }

    const maxSize =
      isVideo
        ? 50 * 1024 * 1024
        : 12 * 1024 * 1024;

    if (
      selected.size >
      maxSize
    ) {
      setError(
        isVideo
          ? "Videos can be up to 50 MB."
          : "Photos can be up to 12 MB.",
      );

      return;
    }

    resetFile();

    setFile(selected);

    setPreviewUrl(
      URL.createObjectURL(
        selected,
      ),
    );
  }

  async function submit() {
    if (!file) {
      setError(
        "Choose a photo or video first.",
      );
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const supabase =
        createPublicSupabaseClient();

      const mediaType =
        file.type.startsWith(
          "video/",
        )
          ? "video"
          : "photo";

      const extension =
        getExtension(file);

      const fileId =
        crypto.randomUUID();

      const directory =
        eventId ??
        "general";

      const storagePath =
        `guest/${directory}/` +
        `${Date.now()}-${fileId}.${extension}`;

      const {
        error:
          uploadError,
      } = await supabase.storage
        .from(
          "wedding-media",
        )
        .upload(
          storagePath,
          file,
          {
            contentType:
              file.type,
            cacheControl:
              "3600",
            upsert: false,
          },
        );

      if (uploadError) {
        console.error(
          uploadError,
        );

        throw new Error(
          "Upload failed. Please try again.",
        );
      }

      const {
        data:
          publicUrlData,
      } = supabase.storage
        .from(
          "wedding-media",
        )
        .getPublicUrl(
          storagePath,
        );

      const response =
        await fetch(
          "/api/live/media",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                eventId:
                  eventId ??
                  null,

                mediaType,

                mediaUrl:
                  publicUrlData
                    .publicUrl,

                guestName:
                  guestName.trim() ||
                  null,

                caption:
                  caption.trim() ||
                  null,
              }),
          },
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ??
            "Unable to submit your moment.",
        );
      }

      setSubmitted(true);

      setGuestName("");
      setCaption("");

      resetFile();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to upload your moment.",
      );
    } finally {
      setUploading(false);
    }
  }

  if (submitted) {
    return (
      <section className="px-5 py-10 sm:px-6 sm:py-14">
        <div className="relative mx-auto max-w-xl overflow-hidden rounded-[28px] bg-[#35151c] px-6 py-10 text-center text-[#f8efe7] shadow-[0_20px_60px_rgba(53,21,28,0.15)] sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[#b45e43]/25 blur-[70px]"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-[#d49a52]/15 blur-[70px]"
          />

          <div className="relative">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d8bd8c]/35 bg-white/[0.05]">
              <Check
                size={19}
                className="text-[#d8bd8c]"
              />
            </div>

            <p className="mt-5 text-[8px] font-bold uppercase tracking-[0.26em] text-[#d8bd8c]">
              Thank you
            </p>

            <h2 className="font-display mt-2 text-4xl tracking-[-0.05em] text-[#f8efe7]">
              Moment received.
            </h2>

            <p className="font-editorial mx-auto mt-3 max-w-sm text-sm italic leading-6 text-[#f8efe7]/65">
              You&apos;ve added a
              little piece to the
              story of this day.
            </p>

            <p className="mx-auto mt-4 max-w-xs text-[11px] leading-5 text-[#d8bd8c]/75">
              It will appear on the
              wedding wall once the
              family approves it.
            </p>

            <button
              type="button"
              onClick={() =>
                setSubmitted(
                  false,
                )
              }
              className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-6 text-xs font-semibold text-[#f8efe7] transition hover:bg-white/[0.1]"
            >
              <ImagePlus
                size={14}
              />

              Share another
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="share-moment"
      className="px-5 py-9 sm:px-6 sm:py-13"
    >
      <div className="mx-auto max-w-xl">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <Sparkles
              size={12}
              className="text-[#b45e43]"
            />

            <p className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#b45e43]">
              You&apos;re part of
              the story
            </p>
          </div>

          <h2 className="font-display mt-3 text-[clamp(2.6rem,10vw,4.4rem)] leading-[0.94] tracking-[-0.055em] text-[#35151c]">
            Caught something
            <span className="font-editorial ml-2 italic text-[#b45e43]">
              beautiful?
            </span>
          </h2>

          <p className="mx-auto mt-4 max-w-sm text-[13px] leading-6 text-[#76686a]">
            Add your photo or video
            to Nishita &amp;
            Mayur&apos;s wedding
            memories.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          onChange={
            chooseFile
          }
          className="hidden"
        />

        {!file ? (
          <button
            type="button"
            onClick={() =>
              inputRef.current?.click()
            }
            className="group relative mt-7 w-full overflow-hidden rounded-[24px] bg-[#35151c] px-5 py-6 text-[#f8efe7] shadow-[0_16px_45px_rgba(53,21,28,0.12)] transition duration-300 hover:-translate-y-0.5"
          >
            <div
              aria-hidden="true"
              className="absolute -right-14 -top-20 h-44 w-44 rounded-full bg-[#b45e43]/25 blur-[55px]"
            />

            <div className="relative flex items-center gap-4 text-left">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#d8bd8c]/25 bg-white/[0.06]">
                <Camera
                  size={20}
                  className="text-[#d8bd8c]"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-display text-xl tracking-[-0.03em]">
                  Share a moment
                </p>

                <p className="mt-1 text-[10px] leading-4 text-[#f8efe7]/55">
                  Photo up to 12 MB
                  · Video up to 50
                  MB
                </p>
              </div>

              <div className="flex shrink-0 gap-2 text-[#d8bd8c]/75">
                <Camera
                  size={15}
                />

                <Video
                  size={15}
                />
              </div>
            </div>
          </button>
        ) : (
          <div className="mt-7">
            <div className="relative overflow-hidden rounded-[22px] bg-[#261b1d] shadow-[0_18px_45px_rgba(38,27,29,0.14)]">
              {file.type.startsWith(
                "video/",
              ) ? (
                <video
                  src={
                    previewUrl ??
                    undefined
                  }
                  controls
                  playsInline
                  className="max-h-[520px] w-full object-contain"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={
                    previewUrl ??
                    undefined
                  }
                  alt="Selected wedding moment"
                  className="max-h-[520px] w-full object-contain"
                />
              )}

              <button
                type="button"
                onClick={
                  resetFile
                }
                aria-label="Remove selected file"
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white backdrop-blur-md"
              >
                <X
                  size={16}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                inputRef.current?.click()
              }
              className="mt-2 text-[10px] font-semibold text-[#8e4438]"
            >
              Choose a different file
            </button>
          </div>
        )}

        {file && (
          <div className="mt-7">
            <div className="border-t border-[#35151c]/10 pt-6">
              <label
                htmlFor="guestName"
                className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#6f5557]"
              >
                Your name
              </label>

              <input
                id="guestName"
                value={
                  guestName
                }
                onChange={(
                  event,
                ) =>
                  setGuestName(
                    event.target
                      .value,
                  )
                }
                maxLength={120}
                placeholder="Optional"
                className="mt-2 w-full border-0 border-b border-[#35151c]/15 bg-transparent px-0 py-3 text-sm text-[#35151c] outline-none placeholder:text-[#9c8e8e] focus:border-[#b45e43]"
              />
            </div>

            <div className="mt-6">
              <label
                htmlFor="caption"
                className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#6f5557]"
              >
                Say something
              </label>

              <textarea
                id="caption"
                rows={2}
                value={caption}
                maxLength={500}
                onChange={(
                  event,
                ) =>
                  setCaption(
                    event.target
                      .value,
                  )
                }
                placeholder="Optional"
                className="mt-2 w-full resize-none border-0 border-b border-[#35151c]/15 bg-transparent px-0 py-3 text-sm leading-6 text-[#35151c] outline-none placeholder:text-[#9c8e8e] focus:border-[#b45e43]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-red-950/[0.05] px-4 py-3 text-xs leading-5 text-red-800"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={
                !file ||
                uploading
              }
              onClick={submit}
              className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#35151c] px-6 text-xs font-bold uppercase tracking-[0.1em] text-[#f8efe7] shadow-[0_10px_30px_rgba(53,21,28,0.12)] transition hover:bg-[#4a2029] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {uploading ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />

                  Sharing moment
                </>
              ) : (
                <>
                  <Send
                    size={15}
                  />

                  Add to the story
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[9px] leading-4 text-[#8d7c7e]">
              Guest submissions are
              reviewed by the family
              before appearing
              publicly.
            </p>
          </div>
        )}

        {!file && error && (
          <p
            role="alert"
            className="mt-4 text-center text-xs text-red-800"
          >
            {error}
          </p>
        )}

        {!file && (
          <div className="mt-5 flex items-center justify-center gap-2 text-[#8d7c7e]">
            <Upload
              size={11}
            />

            <p className="text-[9px]">
              Family moderated before
              publishing
            </p>
          </div>
        )}
      </div>
    </section>
  );
}