import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Plus, Send, Eye, Edit, Trash, Mail, Bell, MessageSquare, Play, Pause, BarChart3 } from 'lucide-react';
import { useEmailCampaigns, EmailTemplate, NotificationCampaign, CampaignStatistics } from '@/hooks/useEmailCampaigns';

export const CampaignsPanel = () => {
  const {
    templates,
    campaigns,
    isLoading,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createCampaign,
    launchCampaign,
    getCampaignStats,
  } = useEmailCampaigns();

  const [activeTab, setActiveTab] = useState('campaigns');
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [showCampaignDialog, setShowCampaignDialog] = useState(false);
  const [showStatsDialog, setShowStatsDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<NotificationCampaign | null>(null);
  const [campaignStats, setCampaignStats] = useState<CampaignStatistics | null>(null);

  // Template form state
  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    body_html: '',
    body_text: '',
    category: 'general',
    template_variables: [] as string[],
    is_active: true,
  });

  // Campaign form state
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    campaign_type: 'email' as 'email' | 'push' | 'sms',
    template_id: '',
    subject: '',
    message: '',
    target_audience: { user_type: 'all' as 'all' | 'verified' | 'admins' },
    scheduled_for: '',
  });

  const resetTemplateForm = () => {
    setTemplateForm({
      name: '',
      subject: '',
      body_html: '',
      body_text: '',
      category: 'general',
      template_variables: [],
      is_active: true,
    });
    setEditingTemplate(null);
  };

  const resetCampaignForm = () => {
    setCampaignForm({
      name: '',
      campaign_type: 'email',
      template_id: '',
      subject: '',
      message: '',
      target_audience: { user_type: 'all' },
      scheduled_for: '',
    });
    setEditingCampaign(null);
  };

  const handleCreateTemplate = async () => {
    try {
      await createTemplate(templateForm);
      setShowTemplateDialog(false);
      resetTemplateForm();
    } catch (error) {
      console.error('Error creating template:', error);
    }
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate) return;
    try {
      await updateTemplate(editingTemplate.id, templateForm);
      setShowTemplateDialog(false);
      resetTemplateForm();
    } catch (error) {
      console.error('Error updating template:', error);
    }
  };

  const handleCreateCampaign = async () => {
    try {
      await createCampaign({
        ...campaignForm,
        status: 'draft',
      });
      setShowCampaignDialog(false);
      resetCampaignForm();
    } catch (error) {
      console.error('Error creating campaign:', error);
    }
  };

  const handleLaunchCampaign = async (campaignId: string) => {
    try {
      await launchCampaign(campaignId);
    } catch (error) {
      console.error('Error launching campaign:', error);
    }
  };

  const handleViewStats = async (campaignId: string) => {
    try {
      const stats = await getCampaignStats(campaignId);
      setCampaignStats(stats);
      setShowStatsDialog(true);
    } catch (error) {
      console.error('Error getting stats:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { label: 'Borrador', variant: 'secondary' as const },
      running: { label: 'Enviando', variant: 'default' as const },
      completed: { label: 'Completada', variant: 'default' as const },
      failed: { label: 'Falló', variant: 'destructive' as const },
      scheduled: { label: 'Programada', variant: 'outline' as const },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getCampaignIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'push': return <Bell className="h-4 w-4" />;
      case 'sms': return <MessageSquare className="h-4 w-4" />;
      default: return <Mail className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Sistema de Comunicaciones Masivas</h2>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="campaigns">Campañas</TabsTrigger>
          <TabsTrigger value="templates">Plantillas</TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Campañas de Comunicación</h3>
            <Dialog open={showCampaignDialog} onOpenChange={setShowCampaignDialog}>
              <DialogTrigger asChild>
                <Button onClick={resetCampaignForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Campaña
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl" aria-describedby="campaign-form-description">
                <DialogHeader>
                  <DialogTitle>
                    {editingCampaign ? 'Editar Campaña' : 'Nueva Campaña'}
                  </DialogTitle>
                  <DialogDescription id="campaign-form-description">
                    Crea y configura campañas de comunicación masiva para tus usuarios
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="campaign-name">Nombre</Label>
                      <Input
                        id="campaign-name"
                        value={campaignForm.name}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Nombre de la campaña"
                      />
                    </div>
                    <div>
                      <Label htmlFor="campaign-type">Tipo</Label>
                      <Select
                        value={campaignForm.campaign_type}
                        onValueChange={(value: 'email' | 'push' | 'sms') => 
                          setCampaignForm(prev => ({ ...prev, campaign_type: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="push">Push Notification</SelectItem>
                          <SelectItem value="sms">SMS</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {campaignForm.campaign_type === 'email' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="template">Plantilla</Label>
                        <Select
                          value={campaignForm.template_id || undefined}
                          onValueChange={(value) => setCampaignForm(prev => ({ ...prev, template_id: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar plantilla" />
                          </SelectTrigger>
                          <SelectContent>
                            {templates.map((template) => (
                              <SelectItem key={template.id} value={template.id}>
                                {template.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="subject">Asunto</Label>
                        <Input
                          id="subject"
                          value={campaignForm.subject}
                          onChange={(e) => setCampaignForm(prev => ({ ...prev, subject: e.target.value }))}
                          placeholder="Asunto del email"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="message">Mensaje</Label>
                    <Textarea
                      id="message"
                      value={campaignForm.message}
                      onChange={(e) => setCampaignForm(prev => ({ ...prev, message: e.target.value }))}
                      placeholder="Contenido del mensaje"
                      className="min-h-[100px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="audience">Audiencia</Label>
                    <Select
                      value={campaignForm.target_audience.user_type}
                      onValueChange={(value: 'all' | 'verified' | 'admins') =>
                        setCampaignForm(prev => ({ 
                          ...prev, 
                          target_audience: { ...prev.target_audience, user_type: value }
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos los usuarios</SelectItem>
                        <SelectItem value="verified">Usuarios verificados</SelectItem>
                        <SelectItem value="admins">Administradores</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowCampaignDialog(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleCreateCampaign}>
                      Crear Campaña
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {campaigns.map((campaign) => (
              <Card key={campaign.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getCampaignIcon(campaign.campaign_type)}
                      <CardTitle className="text-lg">{campaign.name}</CardTitle>
                      {getStatusBadge(campaign.status)}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewStats(campaign.id)}
                      >
                        <BarChart3 className="h-4 w-4" />
                      </Button>
                      {campaign.status === 'draft' && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleLaunchCampaign(campaign.id)}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {campaign.message.substring(0, 100)}...
                    </p>
                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Enviados:</span> {campaign.sent_count}
                      </div>
                      <div>
                        <span className="font-medium">Entregados:</span> {campaign.delivered_count}
                      </div>
                      <div>
                        <span className="font-medium">Abiertos:</span> {campaign.opened_count}
                      </div>
                      <div>
                        <span className="font-medium">Clicks:</span> {campaign.clicked_count}
                      </div>
                    </div>
                    {campaign.total_recipients > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Progreso</span>
                          <span>{Math.round((campaign.sent_count / campaign.total_recipients) * 100)}%</span>
                        </div>
                        <Progress 
                          value={(campaign.sent_count / campaign.total_recipients) * 100} 
                          className="h-2"
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Plantillas de Email</h3>
            <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
              <DialogTrigger asChild>
                <Button onClick={resetTemplateForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Plantilla
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" aria-describedby="template-form-description">
                <DialogHeader>
                  <DialogTitle>
                    {editingTemplate ? 'Editar Plantilla' : 'Nueva Plantilla'}
                  </DialogTitle>
                  <DialogDescription id="template-form-description">
                    Crea plantillas reutilizables para tus campañas de email
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="template-name">Nombre</Label>
                      <Input
                        id="template-name"
                        value={templateForm.name}
                        onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Nombre de la plantilla"
                      />
                    </div>
                    <div>
                      <Label htmlFor="template-category">Categoría</Label>
                      <Select
                        value={templateForm.category}
                        onValueChange={(value) => setTemplateForm(prev => ({ ...prev, category: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">General</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="notifications">Notificaciones</SelectItem>
                          <SelectItem value="welcome">Bienvenida</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="template-subject">Asunto</Label>
                    <Input
                      id="template-subject"
                      value={templateForm.subject}
                      onChange={(e) => setTemplateForm(prev => ({ ...prev, subject: e.target.value }))}
                      placeholder="Asunto del email"
                    />
                  </div>

                  <div>
                    <Label htmlFor="template-html">Contenido HTML</Label>
                    <Textarea
                      id="template-html"
                      value={templateForm.body_html}
                      onChange={(e) => setTemplateForm(prev => ({ ...prev, body_html: e.target.value }))}
                      placeholder="Contenido HTML del email"
                      className="min-h-[200px] font-mono text-sm"
                    />
                  </div>

                  <div>
                    <Label htmlFor="template-text">Contenido de Texto (opcional)</Label>
                    <Textarea
                      id="template-text"
                      value={templateForm.body_text}
                      onChange={(e) => setTemplateForm(prev => ({ ...prev, body_text: e.target.value }))}
                      placeholder="Versión de texto plano"
                      className="min-h-[100px]"
                    />
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={editingTemplate ? handleUpdateTemplate : handleCreateTemplate}>
                      {editingTemplate ? 'Actualizar' : 'Crear'} Plantilla
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4">
            {templates.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{template.subject}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Badge variant="outline">{template.category}</Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTemplate(template);
                          setTemplateForm({
                            name: template.name,
                            subject: template.subject,
                            body_html: template.body_html,
                            body_text: template.body_text || '',
                            category: template.category,
                            template_variables: template.template_variables,
                            is_active: template.is_active,
                          });
                          setShowTemplateDialog(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTemplate(template.id)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Statistics Dialog */}
      <Dialog open={showStatsDialog} onOpenChange={setShowStatsDialog}>
              <DialogContent className="max-w-2xl" aria-describedby="campaign-stats-description">
                <DialogHeader>
                  <DialogTitle>Estadísticas de Campaña</DialogTitle>
                  <DialogDescription id="campaign-stats-description">
                    Visualiza métricas detalladas y el rendimiento de tu campaña
                  </DialogDescription>
                </DialogHeader>
          {campaignStats && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium">Campaña: {campaignStats.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    Tipo: {campaignStats.campaign_type.toUpperCase()}
                  </p>
                </div>
                <div className="text-right">
                  {getStatusBadge(campaignStats.status)}
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{campaignStats.total_recipients}</div>
                    <p className="text-xs text-muted-foreground">Total Destinatarios</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{campaignStats.delivery_rate}%</div>
                    <p className="text-xs text-muted-foreground">Tasa de Entrega</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{campaignStats.open_rate}%</div>
                    <p className="text-xs text-muted-foreground">Tasa de Apertura</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-2xl font-bold">{campaignStats.click_rate}%</div>
                    <p className="text-xs text-muted-foreground">Tasa de Click</p>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Progreso Detallado</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Enviados</span>
                    <span>{campaignStats.sent_count} / {campaignStats.total_recipients}</span>
                  </div>
                  <Progress value={(campaignStats.sent_count / campaignStats.total_recipients) * 100} />
                  
                  <div className="flex justify-between text-sm">
                    <span>Entregados</span>
                    <span>{campaignStats.delivered_count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Abiertos</span>
                    <span>{campaignStats.opened_count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Clicks</span>
                    <span>{campaignStats.clicked_count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Fallos</span>
                    <span>{campaignStats.failed_count}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};