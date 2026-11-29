import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, MessageSquare, RefreshCw, Search, X } from 'lucide-react';
import { adminService } from '../services/adminService.js';
import { getApiErrorMessage } from '../../../services/apiClient.js';

const CATEGORIES = [
    ['bug', 'Lỗi'], ['ui', 'UI/UX'], ['performance', 'Hiệu năng'], ['idea', 'Ý tưởng'],
    ['question', 'Câu hỏi'], ['content', 'Nội dung'], ['other', 'Khác'],
];
const STATUSES = [['NEW', 'Mới'], ['IN_REVIEW', 'Đang xem'], ['RESOLVED', 'Đã xử lý']];
const inputClass = 'min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b3c8f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';

function dateTime(value) {
    if (!value) return '—';
    return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}
const categoryLabel = value => CATEGORIES.find(([key]) => key === value)?.[1] || value || 'Khác';
const statusLabel = value => STATUSES.find(([key]) => key === value)?.[1] || value || 'Mới';
const statusClass = value => value === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800'
    : value === 'IN_REVIEW' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800';

export default function AdminFeedbackPage() {
    const [filters, setFilters] = useState({ search: '', category: '', status: '', from: '', to: '' });
    const [appliedFilters, setAppliedFilters] = useState(filters);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(20);
    const [refreshKey, setRefreshKey] = useState(0);
    const [data, setData] = useState({ content: [], totalElements: 0, page: 0, size: 20 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selected, setSelected] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState('');
    const [statusDraft, setStatusDraft] = useState('');
    const [savingStatus, setSavingStatus] = useState(false);
    const [statusError, setStatusError] = useState('');

    const params = useMemo(() => ({
        ...Object.fromEntries(Object.entries(appliedFilters).filter(([, value]) => value)), page, size,
    }), [appliedFilters, page, size]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        adminService.listFeedback(params)
            .then(result => { if (active) setData(result || { content: [], totalElements: 0, page, size }); })
            .catch(requestError => { if (active) setError(getApiErrorMessage(requestError)); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [params, refreshKey, page, size]);

    const applyFilters = event => {
        event.preventDefault();
        setPage(0);
        setAppliedFilters({ ...filters });
    };
    const resetFilters = () => {
        const empty = { search: '', category: '', status: '', from: '', to: '' };
        setFilters(empty);
        setAppliedFilters(empty);
        setPage(0);
    };
    const openDetail = async id => {
        setSelected(null);
        setDetailError('');
        setDetailLoading(true);
        try {
            const feedback = await adminService.getFeedback(id);
            setSelected(feedback);
            setStatusDraft(feedback.status || 'NEW');
        } catch (requestError) {
            setDetailError(getApiErrorMessage(requestError));
        } finally {
            setDetailLoading(false);
        }
    };
    const saveStatus = async () => {
        if (!selected || statusDraft === selected.status) return;
        setSavingStatus(true);
        setStatusError('');
        try {
            const updated = await adminService.updateFeedbackStatus(selected.id, statusDraft);
            setSelected(updated);
            setStatusDraft(updated.status);
            setRefreshKey(value => value + 1);
        } catch (requestError) {
            setStatusError(getApiErrorMessage(requestError));
        } finally {
            setSavingStatus(false);
        }
    };

    const totalPages = Math.max(1, Math.ceil(data.totalElements / size));
    const firstRow = data.totalElements ? page * size + 1 : 0;
    const lastRow = Math.min(data.totalElements, (page + 1) * size);

    return (
        <section className="space-y-5">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Phản hồi người dùng</h1>
                    <p className="mt-1 text-sm text-slate-600">Xem góp ý, trang phát sinh và cập nhật trạng thái xử lý.</p>
                </div>
                <button type="button" className={buttonClass} disabled={loading} onClick={() => setRefreshKey(value => value + 1)}>
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''}/> Tải lại
                </button>
            </header>

            <form onSubmit={applyFilters} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-6">
                <label className="space-y-1 text-sm font-medium text-slate-700 xl:col-span-2">
                    Tìm kiếm
                    <span className="relative block">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                        <input className={`${inputClass} w-full pl-9`} value={filters.search} maxLength={120} placeholder="Nội dung hoặc email"
                               onChange={event => setFilters(current => ({ ...current, search: event.target.value }))}/>
                    </span>
                </label>
                <label className="space-y-1 text-sm font-medium text-slate-700">Loại góp ý
                    <select className={`${inputClass} w-full`} value={filters.category} onChange={event => setFilters(current => ({ ...current, category: event.target.value }))}>
                        <option value="">Tất cả loại</option>{CATEGORIES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
                <label className="space-y-1 text-sm font-medium text-slate-700">Trạng thái
                    <select className={`${inputClass} w-full`} value={filters.status} onChange={event => setFilters(current => ({ ...current, status: event.target.value }))}>
                        <option value="">Tất cả trạng thái</option>{STATUSES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
                <label className="space-y-1 text-sm font-medium text-slate-700">Từ ngày
                    <input type="date" className={`${inputClass} w-full`} value={filters.from} onChange={event => setFilters(current => ({ ...current, from: event.target.value }))}/>
                </label>
                <label className="space-y-1 text-sm font-medium text-slate-700">Đến ngày
                    <input type="date" className={`${inputClass} w-full`} value={filters.to} onChange={event => setFilters(current => ({ ...current, to: event.target.value }))}/>
                </label>
                <div className="flex items-end gap-2 xl:col-span-6">
                    <button className={buttonClass} type="submit">Lọc</button>
                    <button className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50" type="button" onClick={resetFilters}>Xóa lọc</button>
                </div>
            </form>

            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
            {detailError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{detailError}</div>}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-sm text-slate-600">
                    <span>{data.totalElements} góp ý</span>
                    <label className="flex items-center gap-2">Mỗi trang
                        <select className={inputClass} value={size} onChange={event => { setPage(0); setSize(Number(event.target.value)); }}>
                            {[10, 20, 50].map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                    </label>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600"><tr>
                            <th className="px-4 py-3 font-semibold">Ngày gửi</th><th className="px-4 py-3 font-semibold">Loại</th>
                            <th className="px-4 py-3 font-semibold">Nội dung</th><th className="px-4 py-3 font-semibold">Người gửi</th>
                            <th className="px-4 py-3 font-semibold">Trạng thái</th><th className="px-4 py-3 font-semibold"><span className="sr-only">Chi tiết</span></th>
                        </tr></thead>
                        <tbody className="divide-y divide-slate-100">
                            {data.content.map(item => <tr key={item.id} className="hover:bg-slate-50">
                                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{dateTime(item.createdAt)}</td>
                                <td className="px-4 py-3">{categoryLabel(item.category)}</td>
                                <td className="max-w-[360px] px-4 py-3 text-slate-700"><span className="line-clamp-2">{item.content}</span></td>
                                <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{item.userEmail || '—'}</td>
                                <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(item.status)}`}>{statusLabel(item.status)}</span></td>
                                <td className="px-4 py-3 text-right"><button className="font-semibold text-[#0b3c8f] underline-offset-2 hover:underline" onClick={() => openDetail(item.id)}>Chi tiết</button></td>
                            </tr>)}
                            {!loading && data.content.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500"><MessageSquare className="mx-auto mb-2 text-slate-300" size={24}/>Chưa có phản hồi phù hợp với bộ lọc.</td></tr>}
                            {loading && data.content.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500">Đang tải phản hồi…</td></tr>}
                        </tbody>
                    </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm">
                    <span className="text-slate-600">Hiển thị {firstRow}–{lastRow} trong {data.totalElements} bản ghi · Trang {page + 1}/{totalPages}</span>
                    <div className="flex gap-2">
                        <button className="rounded-xl border border-slate-300 px-3 py-2 font-medium disabled:opacity-40" disabled={page === 0 || loading} onClick={() => setPage(value => value - 1)}>Trước</button>
                        <button className="rounded-xl border border-slate-300 px-3 py-2 font-medium disabled:opacity-40" disabled={page + 1 >= totalPages || loading} onClick={() => setPage(value => value + 1)}>Sau</button>
                    </div>
                </div>
            </div>

            {(detailLoading || selected) && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
                <section role="dialog" aria-modal="true" aria-labelledby="feedback-detail-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                    {detailLoading ? <p role="status" className="p-8 text-center text-slate-600">Đang tải chi tiết…</p> : selected && <>
                        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
                            <div><h2 id="feedback-detail-title" className="text-xl font-bold">Chi tiết góp ý</h2><p className="mt-1 text-sm text-slate-500">{dateTime(selected.createdAt)} · {categoryLabel(selected.category)}</p></div>
                            <button aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setSelected(null)}><X size={20}/></button>
                        </header>
                        <div className="space-y-5 p-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Người gửi</p><p className="mt-1 break-all text-sm">{selected.userEmail || '—'}</p></div>
                                <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trang gửi</p>{selected.pageUrl ? <a className="mt-1 inline-flex items-center gap-1 break-all text-sm text-blue-700 underline" href={selected.pageUrl.startsWith('/') ? selected.pageUrl : '#'} target="_blank" rel="noreferrer">{selected.pageUrl}<ExternalLink size={14}/></a> : <p className="mt-1 text-sm">—</p>}</div>
                            </div>
                            <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Nội dung</p><p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">{selected.content}</p></div>
                            {selected.imageUrl && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ảnh đính kèm</p><a href={selected.imageUrl} target="_blank" rel="noreferrer"><img src={selected.imageUrl} alt="Ảnh đính kèm feedback" className="mt-2 max-h-80 rounded-xl border border-slate-200 object-contain"/></a></div>}
                            <div className="flex flex-wrap items-end gap-3 border-t border-slate-200 pt-4">
                                <label className="min-w-48 flex-1 text-sm font-medium text-slate-700">Trạng thái
                                    <select className={`${inputClass} mt-1 block w-full`} value={statusDraft} onChange={event => setStatusDraft(event.target.value)}>
                                        {STATUSES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                                    </select>
                                </label>
                                <button className={buttonClass} disabled={savingStatus || statusDraft === selected.status} onClick={saveStatus}>{savingStatus ? 'Đang lưu…' : 'Lưu trạng thái'}</button>
                            </div>
                            {statusError && <p role="alert" className="text-sm text-red-600">{statusError}</p>}
                        </div>
                    </>}
                </section>
            </div>}
        </section>
    );
}
