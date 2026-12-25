import { Link, Navigate, useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { validUuid } from "@/lib/matches-api";
import { validVenueDate } from "@/lib/public-venues-api";

export default function VenueBookingSelectTimeSlot() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const id = params.get("id");
  const date = params.get("date");
  if (validUuid(id)) {
    const query = new URLSearchParams({ id });
    if (date && validVenueDate(date)) query.set("date", date);
    return <Navigate to={`/chi-tiet-san?${query}`} replace />;
  }
  return (
    <div className="flex min-h-full flex-col bg-page-background">
      <AppHeader mode="guest" />
      <main className="px-12 py-8 mobile:px-4">
        <h1 className="text-heading-2 font-heading-2">Chọn sân trước khi đặt</h1>
        <p className="mt-3 text-body">Lịch đặt sân được lấy theo sân và ngày đã chọn, không có lịch mẫu.</p>
        <Link to="/san-doi-tac" className="mt-4 inline-block text-brand-700 underline">Xem sân đối tác</Link>
      </main>
    </div>
  );
}
