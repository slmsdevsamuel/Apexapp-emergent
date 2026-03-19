import React, { useEffect, useState } from 'react';
import { ClientSidebar } from '@/components/layout/ClientSidebar';
import { ClientMobileBottomNav } from '@/components/layout/MobileNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { projectsAPI } from '@/utils/api';
import { toast } from 'sonner';
import { FileText, Download } from 'lucide-react';

const ClientFiles = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      const projectsRes = await projectsAPI.getAll();
      if (projectsRes.data.length > 0) {
        const filesRes = await projectsAPI.getFiles(projectsRes.data[0].project_id);
        setFiles(filesRes.data);
      }
    } catch (error) {
      toast.error('Erro ao carregar arquivos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ClientSidebar />
      <ClientMobileBottomNav />
      <div className="flex-1 md:ml-64 p-4 md:p-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="files-page-title">Meus Arquivos</h1>
          <p className="text-slate-600">Documentos e imagens do seu projeto</p>
        </div>

        {loading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : files.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="text-slate-600">Nenhum arquivo disponível ainda</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {files.map((file) => (
              <Card key={file.file_id} className="p-6 hover:shadow-md transition-shadow" data-testid={`file-${file.file_id}`}>
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 truncate mb-1">{file.filename}</p>
                    <p className="text-xs text-slate-500 mb-3">{new Date(file.uploaded_at).toLocaleDateString('pt-BR')}</p>
                    <a
                      href={`${process.env.REACT_APP_BACKEND_URL}/api/files/download/${file.filename}`}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button size="sm" variant="outline" className="w-full" data-testid={`download-${file.file_id}`}>
                        <Download className="w-4 h-4 mr-2" />
                        Baixar
                      </Button>
                    </a>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientFiles;
