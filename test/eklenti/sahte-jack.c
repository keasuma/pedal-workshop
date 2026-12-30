#include <windows.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
typedef unsigned int N; typedef int(*PC)(N,void*); static PC pc; static void*pa; static HANDLE th; static volatile int run; typedef struct{char n[64];int in;float b[1024];int src;}Port; static Port P[4]; static int np; static Port S[8]; static float mx[4]; static int con;
#define X __declspec(dllexport)
static void si(){for(int i=0;i<8;i++)sprintf(S[i].n,i<4?"system:capture_%d":"system:playback_%d",i%4+1);}
X void* jack_client_open(const char*n,int o,int*s,...){si();return getenv("JACKSUZ")?0:(void*)1;} X int jack_client_close(void*c){FILE*f=fopen("Z:\\tmp\\wn\\jack.txt","a");fprintf(f,"kapandi bagli=%d cikis %.3f %.3f\n",con,mx[0],mx[1]);fclose(f);return 0;}
X N jack_get_sample_rate(void*c){return 48000;} X N jack_get_buffer_size(void*c){return 256;} X int jack_set_process_callback(void*c,PC p,void*a){pc=p;pa=a;return 0;}
static DWORD WINAPI T(void*x){double ph=0;LARGE_INTEGER f,t;QueryPerformanceFrequency(&f);QueryPerformanceCounter(&t);double nx=t.QuadPart;timeBeginPeriod(1);while(run){for(int k=0;k<np;k++)if(P[k].in)for(int i=0;i<256;i++)P[k].b[i]=P[k].src==2?.25*sin((ph+i)*.05):0;ph+=256;pc(256,pa);int o=0;for(int k=0;k<np;k++)if(!P[k].in){for(int i=0;i<256;i++)if(fabs(P[k].b[i])>mx[o])mx[o]=fabs(P[k].b[i]);o++;}nx+=f.QuadPart*256./48000;for(;;){QueryPerformanceCounter(&t);if(t.QuadPart>=nx)break;Sleep(1);}}return 0;}
X int jack_activate(void*c){run=1;th=CreateThread(0,0,T,0,0,0);return 0;} X int jack_deactivate(void*c){run=0;WaitForSingleObject(th,INFINITE);return 0;}
X void* jack_port_register(void*c,const char*n,const char*t,unsigned long f,unsigned long b){Port*p=&P[np++];sprintf(p->n,"Pedal:%s",n);p->in=f==1;p->src=0;return p;} X void* jack_port_get_buffer(void*p,N n){return((Port*)p)->b;} X const char* jack_port_name(void*p){return((Port*)p)->n;}
X const char** jack_get_ports(void*c,const char*a,const char*t,unsigned long f){const char**r=calloc(6,8);for(int i=0;i<4;i++)r[i]=S[(f&2)?i:4+i].n;return r;}
X int jack_connect(void*c,const char*a,const char*b){con++;for(int k=0;k<np;k++)if(!strcmp(P[k].n,b))P[k].src=a[strlen(a)-1]-'0';return 0;} X void jack_free(void*p){free(p);}
