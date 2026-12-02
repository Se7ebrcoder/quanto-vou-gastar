import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <p className="text-5xl font-bold text-brand-700">404</p>
      <p className="mt-2 text-slate-600">Página não encontrada.</p>
      <Link to="/" className="mt-4 inline-block font-medium text-brand-700 underline">Voltar ao início</Link>
    </div>
  );
}
