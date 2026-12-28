"use client";

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime } from "@/lib/matches-api";
import {
  getPlayerSkills, skillLevelLabel, SKILL_LEVEL_DESCRIPTIONS, SKILL_LEVEL_LABELS,
  sportBadgeVariant, updatePlayerSkill, type PlayerSkill,
} from "@/lib/player-api";
import { PlayerError, PlayerLoading } from "./PlayerStates";

const LEVELS = [1, 2, 3, 4];

function PlayerSportSkillLevel() {
  const navigate = useNavigate();
  const [skills, setSkills] = useState<PlayerSkill[]>([]);
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingCode, setSavingCode] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerSkills(controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setSkills(result); setError(""); } })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải trình độ thể thao.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  function currentLevel(skill: PlayerSkill): number | null {
    if (drafts[skill.sportCode] != null) return drafts[skill.sportCode];
    return skill.selfLevel == null ? null : Math.min(4, Math.max(1, Math.round(skill.selfLevel)));
  }

  async function save(skill: PlayerSkill) {
    const level = currentLevel(skill);
    if (level == null || savingCode) return;
    setSavingCode(skill.sportCode);
    setNotice("");
    setActionError("");
    try {
      const updated = await updatePlayerSkill(skill.sportCode, level);
      if (updated) {
        setSkills((current) => current.map((item) => item.sportCode === skill.sportCode ? updated : item));
      }
      setDrafts((current) => {
        const next = { ...current };
        delete next[skill.sportCode];
        return next;
      });
      setNotice(`Đã lưu trình độ ${skill.sportName}.`);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Không thể lưu trình độ.");
    } finally {
      setSavingCode("");
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="player" />
      <div className="flex w-full flex-col items-start">
        <div className="flex w-full flex-col items-start gap-5 px-8 py-6 mobile:gap-4 mobile:px-4 mobile:py-4">
          <div className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start">
            <div className="flex flex-col items-start gap-1">
              <span className="text-heading-1 font-heading-1 text-default-font">Trình độ thể thao</span>
              <span className="text-body font-body text-subtext-color">
                Khai báo trình độ cho từng môn để được ghép đội phù hợp. Cộng đồng sẽ đánh giá lại sau mỗi trận.
              </span>
            </div>
            <Button variant="primary" onClick={() => navigate("/nguoi-choi/ho-so-ca-nhan")}>Về hồ sơ cá nhân</Button>
          </div>

          <div className="flex w-full items-start gap-3 rounded-md border border-solid border-[#fde68a] bg-warning-50 px-4 py-3">
            <span className="text-body-bold font-body-bold text-warning-800">Lưu ý:</span>
            <span className="grow shrink-0 basis-0 text-body font-body text-warning-800">
              Thang trình độ 4 mức dưới đây là tạm thời, đang chờ SportSync công bố tiêu chí chính thức. Chọn mức và bấm Lưu để cập nhật.
            </span>
          </div>

          {notice && <p role="status" className="w-full rounded-lg bg-success-50 px-4 py-2 text-body text-success-800">{notice}</p>}
          {actionError && <p role="alert" className="w-full rounded-lg bg-error-50 px-4 py-2 text-body text-error-700">{actionError}</p>}

          {loading && <PlayerLoading />}
          {!loading && error && <PlayerError message={error} onRetry={retry} />}

          {!loading && !error && skills.map((skill) => {
            const level = currentLevel(skill);
            const declared = skill.selfLevel != null;
            const changed = drafts[skill.sportCode] != null && drafts[skill.sportCode] !== Math.round(skill.selfLevel ?? 0);
            return (
              <div
                key={skill.sportCode}
                className={`flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-default-background px-6 py-5 mobile:px-4 ${declared ? "border-l-4" : "border-dashed"}`}
              >
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="whitespace-nowrap text-heading-2 font-heading-2 text-default-font">{skill.sportName}</span>
                    <Badge variant={declared ? sportBadgeVariant(skill.sportCode) : "neutral"}>
                      {declared ? "Đã khai báo" : "Chưa khai báo"}
                    </Badge>
                  </div>
                  {skill.selfAssessedAt && (
                    <span className="text-caption font-caption text-subtext-color mobile:hidden">
                      Cập nhật {formatVietnamDateTime(skill.selfAssessedAt)}
                    </span>
                  )}
                </div>

                {!declared && level == null ? (
                  <div className="flex w-full items-center justify-between gap-4 rounded-md bg-neutral-50 px-4 py-4 mobile:flex-col mobile:items-start">
                    <div className="flex flex-col items-start gap-1">
                      <span className="text-body-bold font-body-bold text-default-font">Bạn chưa khai báo trình độ {skill.sportName}</span>
                      <span className="text-body font-body text-subtext-color">Chọn một mức bên dưới để khai báo trình độ.</span>
                    </div>
                    <Button variant="secondary" onClick={() => setDrafts((current) => ({ ...current, [skill.sportCode]: 1 }))}>
                      Khai báo trình độ
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex w-full flex-col items-start gap-2">
                      <span className="text-caption-bold font-caption-bold text-subtext-color">Trình độ tự đánh giá</span>
                      <div className="flex w-full items-center gap-1 rounded-md bg-neutral-100 px-1 py-1">
                        {LEVELS.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setDrafts((current) => ({ ...current, [skill.sportCode]: item }))}
                            className={`flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2 ${level === item ? "bg-default-background shadow-sm" : ""}`}
                          >
                            <span className={`whitespace-nowrap text-body ${level === item ? "font-body-bold font-bold text-brand-700" : "font-body text-default-font"}`}>
                              {SKILL_LEVEL_LABELS[item]}
                            </span>
                          </button>
                        ))}
                      </div>
                      {level != null && (
                        <span className="text-body font-body text-subtext-color">{SKILL_LEVEL_DESCRIPTIONS[level]}</span>
                      )}
                    </div>
                    <div className="flex w-full items-stretch gap-3 mobile:flex-col">
                      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-neutral-50 px-4 py-3">
                        <span className="text-caption font-caption text-subtext-color">Tự đánh giá</span>
                        <span className="text-body-bold font-body-bold text-default-font">{declared ? skillLevelLabel(skill.selfLevel) : "Chưa lưu"}</span>
                      </div>
                      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-neutral-50 px-4 py-3">
                        <span className="text-caption font-caption text-subtext-color">Đánh giá từ người chơi</span>
                        <span className="text-body-bold font-body-bold text-default-font">
                          {skill.peerLevel == null ? `Chưa có đánh giá` : `${skillLevelLabel(skill.peerLevel)} · ${skill.peerCount} lượt đánh giá`}
                        </span>
                      </div>
                    </div>
                    <div className="flex w-full justify-end gap-2">
                      {changed && (
                        <Button variant="ghost" size="small" onClick={() => setDrafts((current) => {
                          const next = { ...current };
                          delete next[skill.sportCode];
                          return next;
                        })}>
                          Hủy
                        </Button>
                      )}
                      <Button
                        variant="primary"
                        size="small"
                        disabled={savingCode === skill.sportCode || (declared && !changed)}
                        onClick={() => void save(skill)}
                      >
                        {savingCode === skill.sportCode ? "Đang lưu…" : declared ? "Lưu thay đổi" : "Lưu trình độ"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default PlayerSportSkillLevel;
