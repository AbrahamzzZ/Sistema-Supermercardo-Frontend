import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SesionService } from '../../../../core/services/sesion.service';
import { MenuService } from '../../../../core/services/menu.service';
import { MainLayoutComponent } from './main-layout.component';

describe('MainLayoutComponent', () => {
  let component: MainLayoutComponent;
  let fixture: ComponentFixture<MainLayoutComponent>;
  let menuService: { obtener: ReturnType<typeof vi.fn> };
  let sesion: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    menuService = { obtener: vi.fn(() => of({ data: [] })) };
    sesion = vi.fn(() => null);

    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [
        { provide: SesionService, useValue: { sesion } },
        { provide: MenuService, useValue: menuService }
      ]
    })
      .overrideComponent(MainLayoutComponent, { set: { template: '', imports: [] } })
      .compileComponents();

    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(menuService.obtener).not.toHaveBeenCalled();
  });

  it('loads the menus of the logged-in user', () => {
    sesion.mockReturnValue({ id_Usuario: 7, permisos: [] });

    fixture.detectChanges();

    expect(menuService.obtener).toHaveBeenCalledWith(7);
  });
});
