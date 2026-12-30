"use client";

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  MATCH_FORMATS_BY_SPORT,
  matchFormatOption,
  readCreateTeamDraft,
  saveCreateTeamDraft,
  type MatchFormat,
  type TeamLevel,
  type TeamPlayType,
} from "@/lib/create-team-draft";
import type { MatchSportCode } from "@/lib/matches-api";

const SPORTS: { code: MatchSportCode; label: string }[] = [
  { code: "FOOTBALL", label: "Bóng đá" },
  { code: "BADMINTON", label: "Cầu lông" },
  { code: "PICKLEBALL", label: "Pickleball" },
];
const PLAY_TYPES: { code: TeamPlayType; label: string }[] = [
  { code: "FIND_PLAYERS", label: "Tìm người chơi" },
  { code: "FRIENDLY", label: "Giao lưu" },
];
const LEVELS: { code: TeamLevel; label: string }[] = [
  { code: "BEGINNER", label: "Mới chơi" },
  { code: "INTERMEDIATE", label: "Trung bình" },
  { code: "ADVANCED", label: "Khá" },
  { code: "ANY", label: "Mọi trình độ" },
];
const inputClass =
  "w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]";

function CreateTeamStep1Info() {
  const navigate = useNavigate();
  const [draft] = useState(readCreateTeamDraft);
  const [sportCode, setSportCode] = useState<MatchSportCode>(
    SPORTS.find((sport) => sport.code === draft.sportCode)?.code ?? "FOOTBALL",
  );
  const [matchFormat, setMatchFormat] = useState<MatchFormat>(() => {
    const savedSport = SPORTS.find((sport) => sport.code === draft.sportCode)?.code ?? "FOOTBALL";
    const saved = draft.matchFormat
      ? MATCH_FORMATS_BY_SPORT[savedSport].find((option) => option.code === draft.matchFormat)
      : undefined;
    return (saved ?? MATCH_FORMATS_BY_SPORT[savedSport][0]).code;
  });
  const [teamName, setTeamName] = useState(draft.teamName ?? "");
  const [playType, setPlayType] = useState<TeamPlayType>(
    PLAY_TYPES.find((item) => item.code === draft.playType)?.code ?? "FRIENDLY",
  );
  const [level, setLevel] = useState<TeamLevel>(
    LEVELS.find((item) => item.code === draft.level)?.code ?? "INTERMEDIATE",
  );
  const [description, setDescription] = useState(draft.description ?? "");
  const [formError, setFormError] = useState("");

  function continueToVenue() {
    const name = teamName.trim();
    const text = description.trim();
    const option = matchFormatOption(sportCode, matchFormat);
    if (name.length < 2 || name.length > 120) {
      setFormError("Tên đội phải từ 2 đến 120 ký tự.");
      return;
    }
    if (!option) {
      setFormError("Hãy chọn loại đấu cho môn thể thao này.");
      return;
    }
    if (text.length > 500) {
      setFormError("Mô tả đội tối đa 500 ký tự.");
      return;
    }
    setFormError("");
    const saved = readCreateTeamDraft();
    const keepLocation = saved.location && saved.location.sportCode === sportCode
      ? saved.location
      : undefined;
    saveCreateTeamDraft({
      sportCode,
      teamName: name,
      playType,
      level,
      description: text,
      matchFormat: option.code,
      maxPlayers: option.players,
      location: keepLocation,
    });
    navigate("/tao-doi-2-san-va-thoi-gian");
  }

  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[960px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4"
      >
        <h1
          className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
        >
          Tạo đội mới
        </h1>
        <nav
          className="w-full gap-3 grid grid-cols-4 items-stretch mobile:grid-cols-2 mobile:items-stretch"
        >
          <span
            className="text-caption-bold font-caption-bold text-brand-700"
          >
            1. Thông tin đội
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
          >
            2. Sân và thời gian
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
          >
            3. Quỹ chung
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
          >
            4. Xác nhận
          </span>
        </nav>
        <section
          className="flex w-full flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
          data-layer-name="Step form"
        >
          <h2
            className="text-heading-2 font-heading-2 text-default-font"
          >
            Thông tin đội
          </h2>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Môn thể thao
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              {SPORTS.map((sport) => (
                <Button
                  key={sport.code}
                  variant={sportCode === sport.code ? "primary" : "secondary"}
                  aria-pressed={sportCode === sport.code}
                  onClick={() => {
                    setSportCode(sport.code);
                    setMatchFormat(MATCH_FORMATS_BY_SPORT[sport.code][0].code);
                    setFormError("");
                  }}
                >
                  {sport.label}
                </Button>
              ))}
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Tên đội *
            </span>
            <input
              className={inputClass}
              placeholder="Ví dụ: Đội bóng đá giao lưu Hải Châu"
              value={teamName}
              onChange={(event) => { setTeamName(event.target.value); setFormError(""); }}
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Hình thức chơi
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              {PLAY_TYPES.map((item) => (
                <Button
                  key={item.code}
                  variant={playType === item.code ? "primary" : "secondary"}
                  aria-pressed={playType === item.code}
                  onClick={() => { setPlayType(item.code); setFormError(""); }}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Trình độ
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              {LEVELS.map((item) => (
                <Button
                  key={item.code}
                  variant={level === item.code ? "primary" : "secondary"}
                  aria-pressed={level === item.code}
                  onClick={() => { setLevel(item.code); setFormError(""); }}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Loại đấu *
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              {MATCH_FORMATS_BY_SPORT[sportCode].map((option) => (
                <Button
                  key={option.code}
                  variant={matchFormat === option.code ? "primary" : "secondary"}
                  aria-pressed={matchFormat === option.code}
                  onClick={() => { setMatchFormat(option.code); setFormError(""); }}
                >
                  {option.label} · {option.players} người
                </Button>
              ))}
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Mô tả đội
            </span>
            <textarea
              className="min-h-[144px] w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Ví dụ: Giao lưu vui vẻ sau giờ làm. Có mặt trước 15 phút, mang giày sân cỏ nhân tạo và áo sáng màu."
              maxLength={500}
              value={description}
              onChange={(event) => { setDescription(event.target.value); setFormError(""); }}
            />
          </div>
          {formError && <p role="alert" className="text-body text-error-700">{formError}</p>}
        </section>
        <div
          className="flex w-full flex-wrap justify-between gap-3 items-stretch"
          data-layer-name="Step actions"
        >
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
          >
            Hủy
          </Button>
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            onClick={(e) => { e.stopPropagation(); continueToVenue(); }}
          >
            Tiếp tục
          </Button>
        </div>
      </main>
      <nav
        className="w-full items-start border-t border-solid border-neutral-200 bg-white px-2 py-2 hidden grid-cols-4 mobile:grid"
      >
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
        >
          Khám phá
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
        >
          Đội của tôi
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center"
        >
          Tạo đội
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trung-tam-thong-bao"); }}
        >
          Thông báo
        </span>
      </nav>
    </div>
  );
}

export default CreateTeamStep1Info;
